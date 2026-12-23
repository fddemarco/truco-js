"""A partido of backgammon at the table: `app.backgammon`'s `Partido` played by the platform's
seats.

Every human seat holds a token; server bots (a `BackgammonLevel` each) play as soon as it is
their turn, and the table passes for whoever can't move. The server rolls, and a move is a whole
turn: its checkers are chosen on the screen and sent together. Between partidas the table waits
and starts the next. Rules cited as (B3.7) are in `docs/reglamento-backgammon.md`.
"""

import random

import structlog

from app.backgammon.board import Move, pips
from app.backgammon.bots import BackgammonLevel, choose_moves, takes, wants_double
from app.backgammon.game import PLAYERS, BackgammonError, Config, Event, Partido, Phase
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

# The wait after a partida before the next (ms), by speed: time to read how it ended.
DEAL_WAIT_MS: dict[GameSpeed, int] = {"normal": 7000, "fast": 6000, "instant": 0}
# About how long the table takes to show each move (ms): `lib/backgammon/session.svelte.ts`.
SHOW_MS = {"tirar": 3500, "mover": 2200, "pasar": 1500, "doblar": 1500, "aceptar": 1200}
MAX_EVENTS = 60  # the table's event log
KEPT_STEPS = 24  # the last moves a player who comes back can still see


def config(body: BackgammonCreate) -> Config:
    return Config(body.target, body.cubo)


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
    """A partido of backgammon at the table."""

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
            raise GameError(f"this partido needs {PLAYERS} seats")
        if any(s.kind == "bot" and not isinstance(s.bot, BackgammonLevel) for s in seats):
            raise GameError("every bot needs its level")
        super().__init__(game_id, seats, speed)
        self.rng = rng or random.Random()
        self.partido = Partido(config, self.rng)
        self.assisted = assisted
        self._shown = 0  # the partida's events already in the table's log
        self._hint: tuple[tuple[int, int], BackgammonHintView] | None = None

    # --- requests -------------------------------------------------------------------

    def play(self, token: str, move: BackgammonPlay) -> BackgammonView:
        """The token's seat rolls, moves or turns the cube; a bot after it plays too."""
        with self.lock:
            seat = self._seen(token)
            self._check_running()
            self._check_unfinished()
            partida = self.partido.partida
            if partida is None or partida.finished:
                raise GameError("no partida is being played")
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
        return self.ended is not None or self.partido.finished

    def describe(self) -> str:
        m, p = self.partido, self.partido.partida
        out = [super().describe(), f"{m.config}, score {m.score}, crawford: {m.crawford}"]
        if p is not None:
            out.append(f"to act: {p.to_act} ({p.phase}), dice {p.dice}, cube {p.cube}")
            for i, checkers in enumerate(p.sides):
                on = {point: n for point, n in enumerate(checkers) if n}
                out.append(f"  seat {i}: {on}, {pips(checkers)} to go")
        return "\n".join(out)

    def _can_deal(self) -> bool:
        partida = self.partido.partida
        return self.started and (partida is None or partida.finished) and not self.finished

    def _deal_wait_ms(self) -> int:
        """Time to read how the partida ended, after the moves still to be shown: the bot's
        since a person's last one."""
        if self.partido.partida is None or self.speed == "instant":
            return 0
        pending = 0
        for step in reversed(self.steps):
            if step.seat is None or (
                self.seats[step.seat].kind == "human" and step.events[0].kind != "pasar"
            ):
                break
            pending += SHOW_MS.get(step.events[0].kind, 0)
        return DEAL_WAIT_MS[self.speed] + pending

    def _deal(self) -> None:
        self.deal_at = None
        partida = self.partido.deal()
        self._shown = 0
        self._log_events()
        self._commit(None)
        log.info(
            "game.dealt", game_id=self.id, partida=self.partido.played + 1, first=partida.to_act
        )
        self._run_bots()

    def _bot_to_act(self) -> int | None:
        """A bot with the turn, or anyone who can only pass: the table does it (B3.7)."""
        partida = self.partido.partida
        if partida is None or partida.to_act is None:
            return None
        seat = partida.to_act
        return seat if partida.stuck or self.seats[seat].kind == "bot" else None

    def _bot_move(self, seat: int) -> bool:
        """A bot plays; one that fails is logged and does the first thing it can."""
        partida = self.partido.partida
        assert partida is not None
        if partida.stuck:
            partida.pass_turn(seat)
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
        # A partida is long, so what is kept is the last moves instead of the last partidas.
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
        m, p = self.partido, self.partido.partida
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
            cubo=m.config.cubo,
            assisted=self.assisted,
            winner=m.winner,
            finished=self.finished,
        )
        if p is None:
            return view
        view.partida = m.played + (not p.finished)
        view.cube, view.cube_for, view.crawford = p.cube, p.cube_for, m.crawford
        if p.result is not None:
            r = p.result
            view.last = BackgammonResultView(
                winner=r.winner, win=r.win, points=r.points, cube=p.cube
            )
        elif p.to_act is not None:
            view.to_act, view.phase = p.to_act, p.phase
            view.dice = list(p.dice) if p.phase == Phase.MOVER else []
            view.can_double = m.may_double(p.to_act)
            if self.assisted and me == p.to_act and not p.stuck and not self.finished:
                view.hint = self._hint_for(p.to_act)
        return view

    # --- internals ------------------------------------------------------------------

    def _act(self, seat: int, kind: str, moves: list[Move]) -> None:
        partida = self.partido.partida
        assert partida is not None
        if kind == "tirar":
            partida.roll(seat)
        elif kind == "mover":
            partida.move(seat, moves)
        elif kind == "doblar":
            self.partido.double(seat)
        else:
            partida.answer(seat, take=kind == "aceptar")
        self._moved(seat)

    def _choice(
        self, seat: int, level: BackgammonLevel, rng: random.Random
    ) -> tuple[str, list[Move]]:
        """What a bot of that level does now."""
        partida = self.partido.partida
        assert partida is not None
        if partida.phase == Phase.TIRAR:
            return ("doblar" if wants_double(self.partido, seat, level) else "tirar"), []
        if partida.phase == Phase.RESPONDER:
            return ("aceptar" if takes(self.partido, seat, level) else "rechazar"), []
        return "mover", list(choose_moves(self.partido, seat, level, rng))

    def _anything(self, seat: int) -> tuple[str, list[Move]]:
        partida = self.partido.partida
        assert partida is not None
        if partida.phase == Phase.RESPONDER:
            return "aceptar", []
        if partida.phase == Phase.TIRAR:
            return "tirar", []
        return "mover", list(next(iter(partida.ways(seat).values())))

    def _hint_for(self, seat: int) -> BackgammonHintView:
        """Worked out once a turn: it takes a while, and every view of the turn asks for it."""
        partida = self.partido.partida
        assert partida is not None
        moment = (self.partido.played, len(partida.events))
        if self._hint is None or self._hint[0] != moment:
            kind, moves = self._choice(seat, BackgammonLevel.DIFICIL, self.rng)  # it draws nothing
            shown = [MoveModel(start=m.start, die=m.die) for m in moves]
            self._hint = (moment, BackgammonHintView(kind=kind, moves=shown))  # type: ignore[arg-type]
        return self._hint[1]

    def _moved(self, seat: int) -> None:
        m = self.partido
        assert m.partida is not None
        if m.partida.finished:
            m.close()
        self._log_events()
        self._commit(seat)
        if m.partida.result is not None:
            r = m.partida.result
            log.info("game.partida_won", game_id=self.id, winner=r.winner, win=r.win)
        if m.finished:
            log.info("game.finished", game_id=self.id, winner=m.winner, score=list(m.score))

    def _log_events(self) -> None:
        """The partida's new events into the table's log (and the step being built)."""
        partida = self.partido.partida
        assert partida is not None
        for e in partida.events[self._shown :]:
            self._event(event_view(e), keep=MAX_EVENTS)
        self._shown = len(partida.events)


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
