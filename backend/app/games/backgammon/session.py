"""A match of backgammon at the table: `app.backgammon`'s `Match` played by the platform's
seats.

Every human seat holds a token; server bots (a `BackgammonLevel` each) play as soon as it is
their turn, and the table passes for whoever can't move. The server rolls, and a move is a whole
turn: its checkers are chosen on the screen and sent together. Between games the table waits
and starts the next. Rules cited as (B3.7) are in `docs/rulebook-backgammon.md`.
"""

import random

import structlog

from app.backgammon.board import Move, pips
from app.backgammon.bots import BackgammonLevel, choose_moves, takes, wants_double
from app.backgammon.game import PLAYERS, BackgammonError, Config, Event, Match, Phase
from app.games.backgammon.schemas import (
    BackgammonCreate,
    BackgammonEventView,
    BackgammonHintView,
    BackgammonPlay,
    BackgammonResultView,
    BackgammonSeatView,
    BackgammonStepView,
    BackgammonView,
    MovedView,
    MoveModel,
)
from app.games.characters import CHARACTER_NAMES, assign_characters
from app.games.platform import GameError, Seat, TableGame
from app.games.table_schemas import EventView, GameSpeed

log = structlog.get_logger("game")

# The wait after a game before the next (ms), by speed: time to read how it ended.
DEAL_WAIT_MS: dict[GameSpeed, int] = {"normal": 7000, "fast": 6000, "instant": 0}
# About how long the table takes to show each move (ms): `lib/backgammon/session.svelte.ts`.
SHOW_MS = {"roll": 3500, "move": 2200, "pass": 1500, "double": 1500, "accept": 1200}
MAX_EVENTS = 60  # the table's event log
KEPT_STEPS = 24  # the last moves a player who comes back can still see


def config(body: BackgammonCreate) -> Config:
    return Config(body.target, body.with_cube)


def seats(body: BackgammonCreate) -> list[Seat]:
    """The table's seats from a create request: characters without repeats, names defaulted."""
    characters = assign_characters([s.character for s in body.seats])
    out = []
    for i, (s, character) in enumerate(zip(body.seats, characters, strict=True)):
        if s.kind == "bot":
            name = s.name.strip() or CHARACTER_NAMES[character]
            out.append(Seat("bot", name, character, s.level, marker=s.marker))
        else:
            out.append(Seat("human", s.name.strip() or f"Jugador {i + 1}", character))
    return out


class BackgammonSession(TableGame[BackgammonView]):
    """A match of backgammon at the table."""

    game = "backgammon"  # type: ignore[reportAssignmentType]

    def __init__(
        self,
        game_id: str,
        config: Config,
        seats: list[Seat],
        rng: random.Random | None = None,
        speed: GameSpeed = "normal",
        assisted: bool = False,
    ) -> None:
        if len(seats) != PLAYERS:
            raise GameError(f"this match needs {PLAYERS} seats")
        if any(s.kind == "bot" and not isinstance(s.bot, BackgammonLevel) for s in seats):
            raise GameError("every bot needs its level")
        super().__init__(game_id, seats, speed)
        self.rng = rng or random.Random()
        self.match = Match(config, self.rng)
        self.assisted = assisted
        self._shown = 0  # the game's events already in the table's log
        self._hint: tuple[tuple[int, int], BackgammonHintView] | None = None

    # --- requests -------------------------------------------------------------------

    def play(self, token: str, move: BackgammonPlay) -> BackgammonView:
        """The token's seat rolls, moves or turns the cube; a bot after it plays too."""
        with self.lock:
            seat = self._seen(token)
            self._check_running()
            self._check_unfinished()
            single_game = self.match.single_game
            if single_game is None or single_game.finished:
                raise GameError("no game is being played")
            moves = [Move(m.start, m.die) for m in move.moves]
            try:
                self._act(seat, move.kind, moves)
            except BackgammonError as e:
                raise GameError(str(e)) from e
            self._run_bots()
            self._touch()
            return self._view(seat, None, move.since)

    # --- the platform's hooks ---------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.ended is not None or self.match.finished

    def describe(self) -> str:
        m, p = self.match, self.match.single_game
        out = [super().describe(), f"{m.config}, score {m.score}, crawford: {m.crawford}"]
        if p is not None:
            out.append(f"to act: {p.to_act} ({p.phase}), dice {p.dice}, cube {p.cube}")
            for i, checkers in enumerate(p.sides):
                on = {point: n for point, n in enumerate(checkers) if n}
                out.append(f"  seat {i}: {on}, {pips(checkers)} to go")
        return "\n".join(out)

    def _can_deal(self) -> bool:
        single_game = self.match.single_game
        return self.started and (single_game is None or single_game.finished) and not self.finished

    def _deal_wait_ms(self) -> int:
        """Time to read how the game ended, after the moves still to be shown: the bot's
        since a person's last one."""
        if self.match.single_game is None or self.speed == "instant":
            return 0
        pending = 0
        for step in reversed(self.steps):
            if step.seat is None or (
                self.seats[step.seat].kind == "human" and step.events[0].kind != "pass"
            ):
                break
            pending += SHOW_MS.get(step.events[0].kind, 0)
        return DEAL_WAIT_MS[self.speed] + pending

    def _deal(self) -> None:
        self.deal_at = None
        single_game = self.match.deal()
        self._shown = 0
        self._log_events()
        self._commit(None)
        log.info(
            "game.dealt",
            game_id=self.id,
            single_game=self.match.played + 1,
            first=single_game.to_act,
        )
        self._run_bots()

    def _bot_to_act(self) -> int | None:
        """A bot with the turn, or anyone who can only pass: the table does it (B3.7)."""
        single_game = self.match.single_game
        if single_game is None or single_game.to_act is None:
            return None
        seat = single_game.to_act
        return seat if single_game.stuck or self.seats[seat].kind == "bot" else None

    def _bot_move(self, seat: int) -> bool:
        """A bot plays; one that fails is logged and does the first thing it can."""
        single_game = self.match.single_game
        assert single_game is not None
        if single_game.stuck:
            single_game.pass_turn(seat)
            self._moved(seat)
            return True
        try:
            kind, moves = self._choice(seat, self.seats[seat].bot, self.rng)
        except Exception:
            log.exception("game.bot_failed", game_id=self.id, seat=seat)
            kind, moves = self._anything(seat)
        self._act(seat, kind, moves)
        return True

    def _commit(self, seat: int | None) -> None:
        super()._commit(seat)
        # A game is long, so what is kept is the last moves instead of the last games.
        self.deal_step = max(self._next_step - KEPT_STEPS, 0)
        self.previous_deal_step = max(self.deal_step - KEPT_STEPS, 0)

    def _add_steps(self, view: BackgammonView, me: int | None, since: int | None) -> None:
        steps = self.steps
        if since is not None:
            start = next((i for i, s in enumerate(steps) if s.index > since), len(steps))
        else:
            # Arriving: the moves since the viewer's last one, from the table before them.
            mine = [i for i, s in enumerate(steps) if me is not None and s.seat == me]
            if not mine or mine[-1] + 1 >= len(steps):
                return
            start = mine[-1] + 1
            view.base = steps[start - 1].views[me]
        view.steps = [
            BackgammonStepView(
                index=s.index, seat=s.seat, events=events_of(s.events), view=s.views[me]
            )
            for s in steps[start:]
        ]

    def _build_view(self, me: int | None, look: int | None, now: int) -> BackgammonView:
        m, p = self.match, self.match.single_game
        view = BackgammonView(
            id=self.id,
            version=self.version,
            server_ms=now,
            started=self.started,
            seats=[
                BackgammonSeatView(
                    seat=i,
                    name=s.name,
                    character=s.character,
                    marker=s.marker,
                    kind=s.kind,
                    joined=s.joined,
                    online=s.online(now),
                    checkers=list(p.sides[i]) if p is not None else [],
                    pips=pips(p.sides[i]) if p is not None else 0,
                )
                for i, s in enumerate(self.seats)
            ],
            score=list(m.score),
            can_deal=self._can_deal(),
            deal_at=self.deal_at,
            events=events_of(self.events),
            me=me,
            target=m.config.target,
            with_cube=m.config.with_cube,
            assisted=self.assisted,
            winner=m.winner,
            finished=self.finished,
        )
        if p is None:
            return view
        view.single_game = m.played + (not p.finished)
        view.cube, view.cube_for, view.crawford = p.cube, p.cube_for, m.crawford
        if p.result is not None:
            r = p.result
            view.last = BackgammonResultView(
                winner=r.winner, win=r.win, points=r.points, cube=p.cube
            )
        elif p.to_act is not None:
            view.to_act, view.phase = p.to_act, p.phase
            view.dice = list(p.dice) if p.phase == Phase.MOVE else []
            view.can_double = m.may_double(p.to_act)
            if self.assisted and me == p.to_act and not p.stuck and not self.finished:
                view.hint = self._hint_for(p.to_act)
        return view

    # --- internals ------------------------------------------------------------------

    def _act(self, seat: int, kind: str, moves: list[Move]) -> None:
        single_game = self.match.single_game
        assert single_game is not None
        if kind == "roll":
            single_game.roll(seat)
        elif kind == "move":
            single_game.move(seat, moves)
        elif kind == "double":
            self.match.double(seat)
        else:
            single_game.answer(seat, take=kind == "accept")
        self._moved(seat)

    def _choice(
        self, seat: int, level: BackgammonLevel, rng: random.Random
    ) -> tuple[str, list[Move]]:
        """What a bot of that level does now."""
        single_game = self.match.single_game
        assert single_game is not None
        if single_game.phase == Phase.ROLL:
            return ("double" if wants_double(self.match, seat, level) else "roll"), []
        if single_game.phase == Phase.ANSWER:
            return ("accept" if takes(self.match, seat, level) else "reject"), []
        return "move", list(choose_moves(self.match, seat, level, rng))

    def _anything(self, seat: int) -> tuple[str, list[Move]]:
        single_game = self.match.single_game
        assert single_game is not None
        if single_game.phase == Phase.ANSWER:
            return "accept", []
        if single_game.phase == Phase.ROLL:
            return "roll", []
        return "move", list(next(iter(single_game.ways(seat).values())))

    def _hint_for(self, seat: int) -> BackgammonHintView:
        """Worked out once a turn: it takes a while, and every view of the turn asks for it."""
        single_game = self.match.single_game
        assert single_game is not None
        moment = (self.match.played, len(single_game.events))
        if self._hint is None or self._hint[0] != moment:
            kind, moves = self._choice(seat, BackgammonLevel.HARD, self.rng)  # it draws nothing
            shown = [MoveModel(start=m.start, die=m.die) for m in moves]
            self._hint = (moment, BackgammonHintView(kind=kind, moves=shown))  # type: ignore[arg-type]
        return self._hint[1]

    def _moved(self, seat: int) -> None:
        m = self.match
        assert m.single_game is not None
        if m.single_game.finished:
            m.close()
        self._log_events()
        self._commit(seat)
        if m.single_game.result is not None:
            r = m.single_game.result
            log.info("game.game_won", game_id=self.id, winner=r.winner, win=r.win)
        if m.finished:
            log.info("game.finished", game_id=self.id, winner=m.winner, score=list(m.score))

    def _log_events(self) -> None:
        """The game's new events into the table's log (and the step being built)."""
        single_game = self.match.single_game
        assert single_game is not None
        for e in single_game.events[self._shown :]:
            self._event(event_view(e), keep=MAX_EVENTS)
        self._shown = len(single_game.events)


def events_of(events: list[EventView]) -> list[BackgammonEventView]:
    return [e for e in events if isinstance(e, BackgammonEventView)]


def event_view(e: Event) -> BackgammonEventView:
    return BackgammonEventView(
        kind=e.kind,
        seat=e.seat,
        dice=list(e.dice),
        seed=e.seed if e.dice and not e.moves else None,
        moves=[MovedView(start=m.start, end=m.end, hit=m.hit) for m in e.moves],
        value=e.value or None,
        win=e.win,
    )
