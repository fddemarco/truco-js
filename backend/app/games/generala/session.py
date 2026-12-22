"""A partida of generala at the table: `app.generala`'s `Partida` played by the platform's seats.

Every human seat holds a token; server bots (a `GeneralaLevel` each) play as soon as it is their
turn. The server rolls: a move only says which dice to keep, and the numbers come from the
partida (docs/adr/0017). Nothing is dealt twice, so there is no wait between hands. Rules cited
as (G3.2) are in `docs/reglamento-generala.md`.
"""

import random

import structlog

from app.games.characters import CHARACTER_NAMES, assign_characters
from app.games.generala.schemas import (
    GeneralaCreate,
    GeneralaEventView,
    GeneralaHintView,
    GeneralaPlay,
    GeneralaSeatView,
    GeneralaStepView,
    GeneralaView,
)
from app.games.platform import GameError, Seat, TableGame
from app.games.table_schemas import EventView, GameKind, GameSpeed
from app.generala.bots import GeneralaLevel, choose
from app.generala.game import Config, Event, GeneralaError, Partida
from app.generala.sheet import ROLLS

log = structlog.get_logger("game")

MAX_EVENTS = 60  # the table's event log
TURN_STEPS = ROLLS + 1  # the most steps a turn takes: its rolls and the box


def config(body: GeneralaCreate) -> Config:
    return Config(len(body.seats), body.doble)


def seats(body: GeneralaCreate) -> list[Seat]:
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


class GeneralaSession(TableGame[GeneralaView]):
    """A partida of generala at the table."""

    game = GameKind.GENERALA

    def __init__(
        self,
        game_id: str,
        config: Config,
        seats: list[Seat],
        rng: random.Random | None = None,
        speed: GameSpeed = "normal",
        assisted: bool = False,
    ) -> None:
        if len(seats) != config.players:
            raise GameError(f"this partida needs {config.players} seats")
        if any(s.kind == "bot" and not isinstance(s.bot, GeneralaLevel) for s in seats):
            raise GameError("every bot needs its level")
        super().__init__(game_id, seats, speed)
        self.rng = rng or random.Random()
        self.partida = Partida(config, self.rng)
        self.assisted = assisted
        self._shown = 0  # the partida's events already in the table's log

    # --- requests -------------------------------------------------------------------

    def play(self, token: str, move: GeneralaPlay) -> GeneralaView:
        """The token's seat rolls or writes a box; the bots after it play too."""
        with self.lock:
            seat = self._seen(token)
            self._check_running()
            self._check_unfinished()
            if not self.partida.dealt:
                raise GameError("the partida hasn't started")
            self._move(seat, move)
            self._run_bots()
            self._touch()
            return self._view(seat, None, move.since)

    # --- the platform's hooks ---------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.ended is not None or self.partida.finished

    def describe(self) -> str:
        p = self.partida
        return "\n".join(
            [
                super().describe(),
                f"turn {p.turn}, to act: {p.to_act}, roll {p.rolls}: {p.dice} (kept {p.kept})",
                *(f"  seat {i} ({sum(s.values())}): {dict(s)}" for i, s in enumerate(p.sheets)),
            ]
        )

    def _can_deal(self) -> bool:
        return self.started and not self.partida.dealt and not self.finished

    def _deal_wait_ms(self) -> int:
        return 0

    def _deal(self) -> None:
        self.deal_at = None
        self.partida.deal()
        self._log_events()
        self._commit(None)
        log.info("game.dealt", game_id=self.id, first=self.partida.to_act)
        self._run_bots()

    def _bot_to_act(self) -> int | None:
        seat = self.partida.to_act
        return seat if seat is not None and self.seats[seat].kind == "bot" else None

    def _bot_move(self, seat: int) -> bool:
        """A bot rolls or writes; one that fails is logged and writes its first open box."""
        p = self.partida
        try:
            choice = choose(p, seat, self.seats[seat].bot, self.rng)
            if choice.box is not None:
                p.write(seat, choice.box)
            else:
                p.roll(seat, choice.keep)
        except Exception:
            log.exception("game.bot_failed", game_id=self.id, seat=seat)
            if p.rolls:
                p.write(seat, p.open(seat)[0])
            else:
                p.roll(seat)
        self._moved(seat)
        return True

    def _commit(self, seat: int | None) -> None:
        super()._commit(seat)
        # A partida has one deal, so what is kept is the last rounds instead of the last hands:
        # enough for a player who comes back to see everyone's turns since theirs.
        kept = TURN_STEPS * len(self.seats)
        self.deal_step = max(self._next_step - kept, 0)
        self.previous_deal_step = max(self.deal_step - kept, 0)

    def _add_steps(self, view: GeneralaView, me: int | None, since: int | None) -> None:
        steps = self.steps
        if since is not None:
            start = next((i for i, s in enumerate(steps) if s.index > since), len(steps))
        else:
            # Arriving: the moves since the viewer's last one, from the table before them.
            mine = [i for i, s in enumerate(steps) if me is not None and s.seat == me]
            start = (mine[-1] if mine else 0) + 1
            if me is None or not self.partida.dealt or start >= len(steps):
                return
            view.base = steps[start - 1].views[me]
        view.steps = [
            GeneralaStepView(
                index=s.index, seat=s.seat, events=events_of(s.events), view=s.views[me]
            )
            for s in steps[start:]
        ]

    def _build_view(self, me: int | None, look: int | None, now: int) -> GeneralaView:
        p = self.partida
        totals = p.totals
        view = GeneralaView(
            id=self.id,
            version=self.version,
            server_ms=now,
            started=self.started,
            seats=[
                GeneralaSeatView(
                    seat=i,
                    name=s.name,
                    character=s.character,
                    marker=s.marker,
                    kind=s.kind,
                    joined=s.joined,
                    online=s.online(now),
                    sheet=dict(p.sheets[i]),
                    total=totals[i],
                )
                for i, s in enumerate(self.seats)
            ],
            score=totals,
            to_act=p.to_act,
            can_deal=self._can_deal(),
            deal_at=self.deal_at,
            events=events_of(self.events),
            me=me,
            doble=p.config.doble,
            boxes=p.config.boxes,
            turn=p.turn,
            dice=list(p.dice),
            kept=list(p.kept),
            rolls=p.rolls,
            rolls_left=ROLLS - p.rolls if p.to_act is not None else 0,
            worth=p.worth(p.to_act) if p.to_act is not None else {},
            assisted=self.assisted,
            servida=p.servida,
            winners=p.winners,
            finished=self.finished,
        )
        if self.assisted and me is not None and p.to_act == me and p.rolls and not self.finished:
            choice = choose(p, me, GeneralaLevel.DIFICIL, self.rng)  # it draws nothing
            view.hint = GeneralaHintView(box=choice.box, keep=list(choice.keep))
        return view

    # --- internals ------------------------------------------------------------------

    def _move(self, seat: int, move: GeneralaPlay) -> None:
        try:
            if move.kind == "tirar":
                self.partida.roll(seat, move.keep)
            elif move.box is None:
                raise GameError("which box?")
            else:
                self.partida.write(seat, move.box)
        except GeneralaError as e:
            raise GameError(str(e)) from e
        self._moved(seat)

    def _moved(self, seat: int) -> None:
        p = self.partida
        self._log_events()
        self._commit(seat)
        if p.finished:
            log.info("game.finished", game_id=self.id, winners=p.winners, scores=p.totals)

    def _log_events(self) -> None:
        """The partida's new events into the table's log (and the step being built)."""
        for e in self.partida.events[self._shown :]:
            self._event(event_view(e), keep=MAX_EVENTS)
        self._shown = len(self.partida.events)


def events_of(events: list[EventView]) -> list[GeneralaEventView]:
    return [e for e in events if isinstance(e, GeneralaEventView)]


def event_view(e: Event) -> GeneralaEventView:
    view = GeneralaEventView(kind=e.kind, seat=e.seat)
    match e.kind:
        case "tirar":
            view.dice, view.kept, view.seed = list(e.dice), list(e.kept), e.seed
        case "anotar":
            view.dice, view.box, view.points = list(e.dice), e.box, [e.points]
        case "resultado":
            view.points = list(e.totals)
    return view
