"""A partida of ludo at the table: `app.ludo`'s `Partida` played by the platform's seats.

Every human seat holds a token; server bots (a `LudoLevel` each) play as soon as it is their
turn. The server rolls (docs/adr/0017), and it moves for anyone who has only one move. Nothing
is dealt twice, so there is no wait between hands. Rules cited as (L3.3) are in
`docs/reglamento-ludo.md`.
"""

import random

import structlog

from app.games.characters import CHARACTER_NAMES, assign_characters
from app.games.ludo.schemas import (
    LudoCreate,
    LudoEventView,
    LudoMoveView,
    LudoPlay,
    LudoSeatView,
    LudoStepView,
    LudoView,
)
from app.games.platform import GameError, Seat, TableGame
from app.games.table_schemas import EventView, GameSpeed
from app.ludo.bots import LudoLevel, choose
from app.ludo.game import Config, Event, LudoError, Partida

log = structlog.get_logger("game")

MAX_EVENTS = 60  # the table's event log
TURN_STEPS = 4  # the steps of a long turn, but for the rare one: two rolls and their moves


def config(body: LudoCreate) -> Config:
    return Config(len(body.seats), body.fichas, body.barreras, body.premio)


def seats(body: LudoCreate) -> list[Seat]:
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


class LudoSession(TableGame[LudoView]):
    """A partida of ludo at the table."""

    game = "ludo"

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
        if any(s.kind == "bot" and not isinstance(s.bot, LudoLevel) for s in seats):
            raise GameError("every bot needs its level")
        super().__init__(game_id, seats, speed)
        self.rng = rng or random.Random()
        self.partida = Partida(config, self.rng)
        self.assisted = assisted

    # --- requests -------------------------------------------------------------------

    def play(self, token: str, body: LudoPlay) -> LudoView:
        """The token's seat rolls or moves; the only move left and the bots after it play too."""
        with self.lock:
            seat = self._seen(token)
            self._check_running()
            self._check_unfinished()
            if not self.partida.dealt:
                raise GameError("the partida hasn't started")
            try:
                if body.kind == "tirar":
                    self.partida.roll(seat)
                elif body.token is None:
                    raise GameError("which token?")
                else:
                    self.partida.move(seat, body.token)
            except LudoError as e:
                raise GameError(str(e)) from e
            self._moved(seat)
            self._run_bots()
            self._touch()
            return self._view(seat, None, body.since)

    # --- the platform's hooks ---------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.ended is not None or self.partida.finished

    def describe(self) -> str:
        p = self.partida
        return "\n".join(
            [
                super().describe(),
                f"turn {p.turn}, to act: {p.to_act}, die {p.die}, {p.sixes} sixes, {p.config}",
                *(f"  seat {i} (arm {p.config.arm(i)}): {t}" for i, t in enumerate(p.tokens)),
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
        """A bot with the turn, or anyone with a single move: the table makes it (L3.3)."""
        p = self.partida
        if p.to_act is None:
            return None
        return p.to_act if self.seats[p.to_act].kind == "bot" or p.forced is not None else None

    def _bot_move(self, seat: int) -> bool:
        """A bot rolls or moves; one that fails is logged and makes its first move."""
        p = self.partida
        if p.die is None:
            p.roll(seat)
        elif p.forced is not None:
            p.move(seat, p.forced)
        else:
            try:
                token = choose(p, self.seats[seat].bot, self.rng)
            except Exception:
                log.exception("game.bot_failed", game_id=self.id, seat=seat)
                token = next(iter(p.moves()))
            p.move(seat, token)
        self._moved(seat)
        return True

    def _commit(self, seat: int | None) -> None:
        super()._commit(seat)
        # A partida has one deal, so what is kept is the last rounds instead of the last hands:
        # enough for a player who comes back to see everyone's turns since theirs.
        kept = TURN_STEPS * len(self.seats)
        self.deal_step = max(self._next_step - kept, 0)
        self.previous_deal_step = max(self.deal_step - kept, 0)

    def _add_steps(self, view: LudoView, me: int | None, since: int | None) -> None:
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
            LudoStepView(index=s.index, seat=s.seat, events=events_of(s.events), view=s.views[me])
            for s in steps[start:]
        ]

    def _build_view(self, me: int | None, look: int | None, now: int) -> LudoView:
        p = self.partida
        moves = p.moves()
        view = LudoView(
            id=self.id,
            version=self.version,
            server_ms=now,
            started=self.started,
            seats=[
                LudoSeatView(
                    seat=i,
                    name=s.name,
                    character=s.character,
                    marker=s.marker,
                    kind=s.kind,
                    joined=s.joined,
                    online=s.online(now),
                    arm=p.config.arm(i),
                    tokens=list(p.tokens[i]),
                    home=p.home(i),
                )
                for i, s in enumerate(self.seats)
            ],
            score=[p.home(i) for i in range(len(self.seats))],
            to_act=p.to_act,
            can_deal=self._can_deal(),
            deal_at=self.deal_at,
            events=events_of(self.events),
            me=me,
            fichas=p.config.fichas,
            barreras=p.config.barreras,
            premio=p.config.premio,
            turn=p.turn,
            die=p.die,
            sixes=p.sixes,
            moves=[
                LudoMoveView(token=token, end=end, eats=len(p.eaten(p.to_act, end)))
                for token, end in moves.items()
                if p.to_act is not None
            ],
            assisted=self.assisted,
            winner=p.winner,
            ranking=p.ranking if p.finished else [],
            finished=self.finished,
        )
        if self.assisted and moves and me is not None and p.to_act == me and not self.finished:
            view.hint = choose(p, LudoLevel.DIFICIL, self.rng)  # it draws nothing
        return view

    # --- internals ------------------------------------------------------------------

    def _moved(self, seat: int) -> None:
        p = self.partida
        self._log_events()
        self._commit(seat)
        if p.finished:
            log.info("game.finished", game_id=self.id, winner=p.winner, turns=p.turn)

    def _log_events(self) -> None:
        """The partida's new events into the table's log (and the step being built)."""
        for e in self.partida.events:
            self._event(event_view(e), keep=MAX_EVENTS)
        self.partida.events.clear()  # a long partida has hundreds, stored on every move


def events_of(events: list[EventView]) -> list[LudoEventView]:
    return [e for e in events if isinstance(e, LudoEventView)]


def event_view(e: Event) -> LudoEventView:
    return LudoEventView(
        kind=e.kind,
        seat=e.seat,
        die=e.die,
        seed=e.seed if e.kind == "tirar" else None,
        token=e.token,
        start=e.start,
        end=e.end,
        target=e.target,
    )
