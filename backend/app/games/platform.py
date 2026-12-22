"""The table platform: what every table game shares, whatever it plays.

A `TableGame` holds the seats (humans with tokens, bots), the host token, presence, the steps
clients animate, and the table's own clock between hands (`deal_at` / `tick`). A game (truco's
`GameSession` in app/games/session.py, and the games after it) subclasses it and supplies the
rules through a few hooks: who may deal, the wait before a deal, dealing, building a seat's
view, which bot is to move and its move.

Nothing here knows a game's rules, the web or the database: app/games/registry.py loads a game
for every request and saves it back, and app/games/local.py runs the same code in the browser.
`now_ms` is read through this module (`platform.now_ms()`), so tests patch it in one place.
"""

import contextlib
import secrets
import threading
import time
from collections.abc import Sequence
from dataclasses import dataclass
from typing import Any, Literal

import structlog

from app.games.characters import Character, Marker
from app.games.table_schemas import EndReason, EndView, EventView, GameKind, GameSpeed, TableView

log = structlog.get_logger("game")

MAX_STEPS = 300  # a hand takes far fewer; older steps are dropped
MAX_BOT_MOVES = 500  # bot moves in a row; a whole partido takes fewer
ONLINE_MS = 20_000  # a human seat seen (a view or a move) this recently is online
FORFEIT_MS = 30_000  # how long the table waits for a player who left before the game ends


class GameError(ValueError):
    """The move or request is not allowed now (HTTP 400)."""


class Forbidden(GameError):
    """Unknown seat or host token, or not this seat's call (HTTP 403)."""


class NotFound(GameError):
    """No such game (HTTP 404)."""


class Conflict(GameError):
    """The seat can't be taken (HTTP 409)."""


def now_ms() -> int:
    return int(time.time() * 1000)


def as_kind[G: "TableGame[Any]"](game: "TableGame[Any]", kind: type[G]) -> G:
    """`game` as the game a route expects; a table of another game is not found there."""
    if not isinstance(game, kind) or game.game != kind.game:  # conga's is a chinchón session
        raise NotFound(f"not a {kind.game} game")
    return game


@dataclass
class Seat:
    kind: Literal["human", "bot"]
    name: str
    character: Character
    # A server bot's settings, in its game's own type (truco: `BotSettings`).
    bot: Any = None
    token: str | None = None
    # A client-side bot (a name from the frontend's roster): it plays from the host's browser
    # with this seat's token instead of on the server.
    client_bot: str | None = None
    last_seen_ms: int = 0  # the seat's last view or move (presence)
    marker: Marker | None = None  # a bot's badge (games saved before it have none)
    # Truco's interactive mode: the player across this human's camera is on, as their last
    # request said, so the players they look at can tell (games saved before it have none).
    look: int | None = None
    left: bool = False  # said they left the table (`TableGame.leave`), until seen again
    # While someone at the table waits for this away player: when the game ends without them
    # (epoch ms).
    forfeit_at: int | None = None

    @property
    def joined(self) -> bool:
        return self.kind == "bot" or self.token is not None

    def online(self, now: int) -> bool:
        """A bot, or a human seen in the last `ONLINE_MS` (a view or a move)."""
        if self.kind == "bot":
            return True
        return self.joined and not self.left and now - self.last_seen_ms < ONLINE_MS


@dataclass
class Step[V: TableView]:
    """One move and the events it set off, with the table right after it as each human seat
    (and a spectator, None) saw it."""

    index: int
    seat: int | None  # who moved; None for a deal or the start
    events: list[EventView]
    views: dict[int | None, V]

    @property
    def deal(self) -> bool:
        return any(e.kind == "reparto" for e in self.events)


class TableGame[V: TableView]:
    """Seats, tokens, presence, steps and the table's deal timer for any table game; `V` is
    its view (truco: `GameView`)."""

    game: GameKind  # set by each game's class
    speed: GameSpeed = "normal"  # games saved before speeds were added load with this
    # Epoch ms the server drops the game if its seats haven't all been taken (app/games/
    # registry.py sets it for online games; None: no deadline, as offline games).
    lobby_until: int | None = None
    # Set once the game ended before its rules ended it: a player forfeited or left, or the
    # host closed it. No move or deal comes after.
    ended: EndView | None = None
    # What this table turned into during a request, stored in its place under the same id: a
    # room into its game, a finished game back into its room (app/games/room.py).
    successor: "TableGame[Any] | None" = None
    # The room this game was started from, if any (its people, for another game).
    room: "TableGame[Any] | None" = None

    def __init__(self, game_id: str, seats: list[Seat], speed: GameSpeed = "normal") -> None:
        if all(s.kind == "bot" for s in seats):
            raise GameError("at least one seat must be human")
        if any(s.kind == "bot" and s.bot is None and s.client_bot is None for s in seats):
            raise GameError("every bot needs settings")
        for s in seats:
            if s.client_bot is not None:
                s.token = secrets.token_urlsafe(16)
        self.id = game_id
        self.speed = speed
        self.seats = seats
        self.host_token = secrets.token_urlsafe(16)
        # Reentrant: a move returns the view it leaves, under the same lock.
        self.lock = threading.RLock()
        self.version = 0
        self.started = False
        self.deal_at: int | None = None  # epoch ms the table deals the next hand
        self.events: list[EventView] = []
        self.steps: list[Step[V]] = []  # the ones loaded for this request (registry)
        self.deal_step: int | None = None  # the index of the last deal's step
        self.previous_deal_step: int | None = None  # the one before (older steps go)
        self._next_step = 0  # step indexes keep counting across a restore
        self._step_events: list[EventView] = []  # since the last step

    # --- the game's hooks -------------------------------------------------------------

    @property
    def finished(self) -> bool:
        """Whether the whole game is over, by its rules or `ended` (stored games are swept
        sooner then)."""
        raise NotImplementedError

    def wake_at(self) -> int | None:
        """The table's next moment of its own (epoch ms): when a request must run it even if
        nobody moved. The deal, the lobby's deadline, or the end of the wait for a player
        who left; a game with more (chancho's bots) adds them."""
        if self.ended is not None:
            return None
        times = [self.deal_at, None if self.started else self.lobby_until]
        times += [s.forfeit_at for s in self.seats]
        return min((t for t in times if t is not None), default=None)

    def describe(self) -> str:
        """The state, readable, for a bug report (`python -m app.games.inspect`): the seats,
        the clock and the last events. A game adds what decides its next move."""
        out = [
            f"game {self.id} ({self.game}): {len(self.seats)} seats, version {self.version}, "
            f"deal_at {self.deal_at}, finished: {self.finished}",
        ]
        for i, s in enumerate(self.seats):
            out.append(f"  seat {i} {s.name} [{s.kind}]")
        if self.ended is not None:
            out.append(f"ended: {self.ended}")
        out.append("last events:")
        for e in self.events[-15:]:
            fields = {k: v for k, v in e.model_dump(mode="json").items() if v is not None}
            out.append(f"  {fields}")
        return "\n".join(out)

    def _side(self, seat: int) -> int:
        """Who `seat` plays for: its team, or itself in games without teams."""
        return seat

    def _playing(self, seat: int) -> bool:
        """Whether `seat` is still in the game (not eliminated)."""
        return True

    def _can_deal(self) -> bool:
        """Whether the table is between hands and should deal the next one."""
        raise NotImplementedError

    def _deal_wait_ms(self) -> int:
        """How long the table waits before dealing, at this game's speed."""
        raise NotImplementedError

    def _deal(self) -> None:
        """Deal the next hand (and commit its step)."""
        raise NotImplementedError

    def _build_view(self, me: int | None, look: int | None, now: int) -> V:
        """The table as seat `me` (None: a spectator) sees it now."""
        raise NotImplementedError

    def _step_view(self, me: int | None, now: int) -> V:
        """The table as `me` sees it right after a move, kept in that move's step."""
        return self._build_view(me, None, now)

    def _add_steps(self, view: V, me: int | None, since: int | None) -> None:
        """Put in `view` the steps it carries: the ones after `since`, or on arrival the
        current hand's since the viewer's last move (and the table before them)."""
        raise NotImplementedError

    def _bot_to_act(self) -> int | None:
        """The seat of a server bot whose turn it is, if any."""
        raise NotImplementedError

    def _bot_move(self, seat: int) -> bool:
        """That bot moves; False if it could not."""
        raise NotImplementedError

    def _on_event(self, event: EventView) -> None:
        """Every event, as it happens (truco keeps its end-of-partido facts from them)."""

    # --- storage ----------------------------------------------------------------------

    def __getstate__(self) -> dict:
        # Steps are many full views: the registry stores each in its own row and loads only
        # the ones a request can need (step indexes go on from `_next_step`).
        state = self.__dict__.copy()
        del state["lock"]
        state["steps"] = []
        return state

    def __setstate__(self, state: dict) -> None:
        self.__dict__.update(state)
        self.lock = threading.RLock()

    # --- requests -------------------------------------------------------------------

    def join(self, seat: int, name: str = "", character: Character | None = None) -> str:
        """Take an open human seat; `character` is kept if no other seat has it."""
        with self.lock:
            if seat >= len(self.seats):  # a one-against-one table has two seats
                raise Conflict(f"seat {seat} is not open")
            target = self.seats[seat]
            if target.kind != "human" or target.joined:
                raise Conflict(f"seat {seat} is not open")
            target.token = secrets.token_urlsafe(16)
            target.last_seen_ms = now_ms()
            if name.strip():
                target.name = name.strip()
            taken = {s.character for i, s in enumerate(self.seats) if i != seat}
            if character is not None and character not in taken:
                target.character = character
            log.info("game.joined", game_id=self.id, seat=seat)
            if not self.started and all(s.joined for s in self.seats):
                self._begin()
            self._touch()
            return target.token

    def _begin(self) -> None:
        """Everyone is here: the table shuffles and deals the first hand like every other."""
        self.started = True
        log.info("game.started", game_id=self.id)
        self._commit(None)  # the table before the first deal

    def tick(self, now: int) -> bool:
        """Deal if the table's wait is over (`now` in epoch ms). True if it dealt."""
        with self.lock:
            if self.ended is not None or self.deal_at is None or now < self.deal_at:
                return False
            if not self._can_deal():
                self.deal_at = None
                return False
            self._deal()
            self._touch()
            return True

    def reset_seat(self, host_token: str, seat: int) -> V:
        """The host frees a human seat (its player lost their token): the old token stops
        working and anyone with the link can take the seat again."""
        with self.lock:
            if not secrets.compare_digest(self.host_token, host_token):
                raise Forbidden("unknown host token")
            if seat >= len(self.seats):
                raise Conflict(f"seat {seat} is not taken")
            target = self.seats[seat]
            if target.kind != "human" or target.token is None:
                raise Conflict(f"seat {seat} is not taken")
            target.token = None
            target.last_seen_ms = 0
            # The host waits for someone else to take it: no countdown on an open seat.
            target.left, target.forfeit_at = False, None
            log.info("game.seat_reset", game_id=self.id, seat=seat)
            self._touch()
            return self._view(None, None, None)

    # --- ending before the rules do -----------------------------------------------------

    def forfeit(self, token: str) -> V:
        """The token's player gives the game up: it ends now, and their side loses."""
        with self.lock:
            seat = self._seen(token)
            self._check_unfinished()
            if self.seats[seat].kind != "human":
                raise Forbidden("only a player can forfeit")
            if not self._playing(seat):
                raise GameError("you are out of the game already")
            self._end("forfeit", seat)
            return self._view(seat, None, None)

    def end(self, host_token: str) -> V:
        """The host ends the game for everyone; nobody wins."""
        with self.lock:
            if not secrets.compare_digest(self.host_token, host_token):
                raise Forbidden("unknown host token")
            self._check_unfinished()
            self._end("host", None)
            return self._view(None, None, None)

    def leave(self, token: str) -> None:
        """The token's player left the table (closed it): they are away from now, without
        waiting `ONLINE_MS`. Any request of theirs after this brings them back."""
        with self.lock:
            seat = self.seats[self.seat_for(token)]
            if seat.kind == "human":
                seat.left = True
                self.check_away(now_ms())

    def check_away(self, now: int) -> None:
        """Start, stop or end the wait for players who left (online games, on every request).
        The table waits `FORFEIT_MS` for each, counted only while someone else is there to
        wait: a table everyone left stays as it was, and a player eliminated may go."""
        with self.lock:
            if not self.started or self.finished:
                return
            waited_for = any(s.kind == "human" and s.online(now) for s in self.seats)
            changed = False
            for i, s in enumerate(self.seats):
                away = waited_for and s.joined and not s.online(now) and self._playing(i)
                if away and s.forfeit_at is None:
                    s.forfeit_at = now + FORFEIT_MS
                    log.info("game.player_away", game_id=self.id, seat=i, left=s.left)
                elif not away and s.forfeit_at is not None:
                    s.forfeit_at = None
                else:
                    continue
                changed = True
            due = [(s.forfeit_at, i) for i, s in enumerate(self.seats) if s.forfeit_at is not None]
            if due and min(due)[0] <= now:
                self._end("away", min(due)[1])
            elif changed:
                self._touch()

    def _end(self, reason: EndReason, seat: int | None) -> None:
        """End the game now. The side of `seat` loses; the winner is the only other side left,
        and nobody when there are several (or no seat to blame)."""
        winners: list[int] = []
        if seat is not None:
            playing = [i for i in range(len(self.seats)) if self._playing(i)]
            rivals = [i for i in playing if self._side(i) != self._side(seat)]
            if len({self._side(i) for i in rivals}) == 1:
                winners = rivals
        self.ended = EndView(reason=reason, seat=seat, winners=winners)
        for s in self.seats:
            s.forfeit_at = None
        log.info("game.ended", game_id=self.id, reason=reason, seat=seat, winners=winners)
        self._touch()

    def _check_running(self) -> None:
        """Refuse a move at a table that hasn't started or was `ended`. A game its rules
        finished may still take some (truco's reclamos, 11.7), so it decides those itself."""
        if not self.started:
            raise GameError("waiting for players")
        if self.ended is not None:
            raise GameError("the game is over")

    def _check_unfinished(self) -> None:
        """Refuse to end a game that isn't being played."""
        self._check_running()
        if self.finished:
            raise GameError("the game is over")

    @property
    def next_step(self) -> int:
        """The index the next step gets."""
        return self._next_step

    def seat_for(self, token: str) -> int:
        for i, seat in enumerate(self.seats):
            if seat.token is not None and secrets.compare_digest(seat.token, token):
                return i
        raise Forbidden("unknown seat token")

    def view(
        self,
        token: str | None = None,
        look: int | None = None,
        since: int | None = None,
        others: Sequence[str] = (),
    ) -> V:
        """The table as `token`'s seat sees it (none: a spectator); `look` is the seat its
        camera is on. The view carries the steps after `since`. `others` are the tokens of
        more seats on the same device: seen too."""
        with self.lock:
            for other in others:
                with contextlib.suppress(Forbidden):  # a seat the host freed
                    self._seen(other)
            me = self._seen(token, look) if token else None
            return self._view(me, look, since)

    # --- internals ------------------------------------------------------------------

    def _seen(self, token: str, look: int | None = None) -> int:
        seat = self.seat_for(token)
        s = self.seats[seat]
        s.last_seen_ms = now_ms()
        if s.left or s.forfeit_at is not None:
            s.left, s.forfeit_at = False, None  # back in time
            log.info("game.player_back", game_id=self.id, seat=seat)
            self._touch()
        return seat

    def _steps_since(
        self, me: int | None, since: int | None, in_hand: bool
    ) -> tuple[list[Step[V]], V | None]:
        """The steps a view carries (`_add_steps`): the ones after `since`. Without it (a
        viewer arriving at the table) and while a hand is being played (`in_hand`), the
        hand's steps since the viewer's last move, or since the last deal, so the moves they
        missed play out from the second value, the table before them as `me` saw it."""
        steps = self.steps
        if since is not None:
            return [s for s in steps if s.index > since], None
        if not in_hand:
            return [], None
        deal = next((i for i in range(len(steps) - 1, -1, -1) if steps[i].deal), None)
        if deal is None:
            return [], None
        start = deal
        for i in range(deal + 1, len(steps)):
            if me is not None and steps[i].seat == me:
                start = i + 1
        if start == 0 or start >= len(steps):
            return [], None
        return steps[start:], steps[start - 1].views[me]

    def _view(self, me: int | None, look: int | None, since: int | None) -> V:
        view = self._build_view(me, look, now_ms())
        view.game = self.game
        view.lobby_until = None if self.started else self.lobby_until
        for s, shown in zip(self.seats, view.seats, strict=True):
            shown.forfeit_at = s.forfeit_at
        if self.ended is not None:
            view.ended = self.ended
            view.to_act = None
        view.step = self.steps[-1].index if self.steps else self._next_step - 1
        if me is None or self.seats[me].kind == "human":
            # Steps keep the views of human seats only: a client-side bot's seat (the host's
            # browser playing it) gets the table as it is now.
            self._add_steps(view, me, since)
        return view

    def _touch(self) -> None:
        self.version += 1
        if self.ended is not None:
            self.deal_at = None
        else:
            self._schedule()

    def _schedule(self) -> None:
        """Between hands the table deals by itself after a wait; otherwise nothing is due."""
        if not self._can_deal():
            self.deal_at = None
        elif self.deal_at is None:
            self.deal_at = now_ms() + self._deal_wait_ms()

    def _commit(self, seat: int | None) -> None:
        """Close a step: the events since the last one, and the table as every human seat and
        a spectator see it now, so clients show each move on the table as it was then."""
        events, self._step_events = self._step_events, []
        viewers = [None, *(i for i, s in enumerate(self.seats) if s.kind == "human")]
        now = now_ms()
        views = {me: self._step_view(me, now) for me in viewers}
        self.steps.append(Step(self._next_step, seat, events, views))
        self._next_step += 1
        del self.steps[:-MAX_STEPS]

    def _event(self, event: EventView, keep: int) -> None:
        """Record an event: in the table's log (the last `keep`) and in the next step."""
        self._on_event(event)
        self.events.append(event)
        self._step_events.append(event)
        del self.events[:-keep]

    def _run_bots(self) -> None:
        """Server bots whose turn it is play now, one after another, until a human (or a
        client-side bot, which the host's browser plays) is to move."""
        for _ in range(MAX_BOT_MOVES):
            seat = self._bot_to_act()
            if seat is None or not self._bot_move(seat):
                return
        log.error("game.bot_loop_cap", game_id=self.id, moves=MAX_BOT_MOVES)
