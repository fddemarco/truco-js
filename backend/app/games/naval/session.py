"""A partida of batalla naval at the table: `app.naval`'s `Partida` played by the platform's seats.

Every human seat holds a token; server bots (a `NavalLevel` each) place their ships at once and
shoot as soon as it is their turn. Where a ship afloat is goes only in its owner's view: a rival
and a spectator get the shots and the ships sunk (N5.5). Rules cited as (N2.5) are in
`docs/reglamento-batalla-naval.md`.
"""

import random

import structlog

from app.games.characters import CHARACTER_NAMES, assign_characters
from app.games.naval.schemas import (
    NavalCreate,
    NavalEventView,
    NavalPlay,
    NavalSeatView,
    NavalStepView,
    NavalView,
    ShipModel,
    ShotView,
)
from app.games.platform import GameError, Seat, TableGame
from app.games.table_schemas import EventView, GameKind, GameSpeed
from app.naval.board import Ship, draw_fleet
from app.naval.bots import NavalLevel, choose
from app.naval.game import PLAYERS, Config, Event, NavalError, Partida

log = structlog.get_logger("game")

MAX_EVENTS = 60  # the table's event log
KEPT_STEPS = 24  # the last moves a player who comes back can still see


def config(body: NavalCreate) -> Config:
    return Config(body.fleet, body.tiros, body.touching)


def seats(body: NavalCreate) -> list[Seat]:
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


class NavalSession(TableGame[NavalView]):
    """A partida of batalla naval at the table."""

    game = GameKind.NAVAL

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
            raise GameError(f"this partida needs {PLAYERS} seats")
        if any(s.kind == "bot" and not isinstance(s.bot, NavalLevel) for s in seats):
            raise GameError("every bot needs its level")
        super().__init__(game_id, seats, speed)
        self.rng = rng or random.Random()
        self.partida = Partida(config, self.rng)
        self.assisted = assisted
        self._shown = 0  # the partida's events already in the table's log
        self._hint: tuple[int, list[int]] = (-1, [])  # the turn it is for, and the cells

    # --- requests -------------------------------------------------------------------

    def play(self, token: str, move: NavalPlay) -> NavalView:
        """The token's seat places its ships or shoots; a bot after it plays too."""
        with self.lock:
            seat = self._seen(token)
            self._check_running()
            self._check_unfinished()
            try:
                if move.kind == "colocar":
                    ships = [Ship(s.kind, s.cell, s.down) for s in move.ships]
                    self.partida.place(seat, ships)
                else:
                    self.partida.fire(seat, move.cells)
            except NavalError as e:
                raise GameError(str(e)) from e
            self._moved(seat)
            self._run_bots()
            self._touch()
            return self._view(seat, None, move.since)

    # --- the platform's hooks ---------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.ended is not None or self.partida.finished

    def describe(self) -> str:
        p = self.partida
        lines = [
            super().describe(),
            f"{p.config}, turn {p.turn}, to act: {p.to_act}, placing: {p.placing}",
        ]
        for i, w in enumerate(p.waters):
            ships = ", ".join(f"{s.kind} {sorted(s.cells)}" for s in w.ships)
            lines.append(f"  seat {i}: {ships or 'not placed'}; shot at {w.shots}")
        return "\n".join(lines)

    def _can_deal(self) -> bool:
        return self.started and not self.partida.dealt and not self.finished

    def _deal_wait_ms(self) -> int:
        return 0

    def _deal(self) -> None:
        self.deal_at = None
        self.partida.deal()
        self._log_events()
        self._commit(None)
        log.info("game.dealt", game_id=self.id)
        self._run_bots()

    def _bot_to_act(self) -> int | None:
        p = self.partida
        waiting = p.placing or ([p.to_act] if p.to_act is not None else [])
        return next((i for i in waiting if self.seats[i].kind == "bot"), None)

    def _bot_move(self, seat: int) -> bool:
        """A bot places its ships or shoots; one that fails is logged and shoots anywhere."""
        p = self.partida
        if seat in p.placing:
            p.place(seat, draw_fleet(p.config.fleet, p.config.touching, self.rng))
        else:
            chart, count = p.chart(seat), p.volley(seat)
            try:
                p.fire(seat, choose(chart, count, self.seats[seat].bot, self.rng))
            except Exception:
                log.exception("game.bot_failed", game_id=self.id, seat=seat)
                p.fire(seat, sorted(chart.open)[:count])
        self._moved(seat)
        return True

    def _commit(self, seat: int | None) -> None:
        super()._commit(seat)
        # A partida has one deal, so what is kept is the last moves instead of the last hands.
        self.deal_step = max(self._next_step - KEPT_STEPS, 0)
        self.previous_deal_step = max(self.deal_step - KEPT_STEPS, 0)

    def _add_steps(self, view: NavalView, me: int | None, since: int | None) -> None:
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
            NavalStepView(index=s.index, seat=s.seat, events=events_of(s.events), view=s.views[me])
            for s in steps[start:]
        ]

    def _build_view(self, me: int | None, look: int | None, now: int) -> NavalView:
        p = self.partida
        placing = p.placing
        to_act = p.to_act
        if placing and not self.finished:
            to_act = me if me in placing else placing[0]
        view = NavalView(
            id=self.id,
            version=self.version,
            server_ms=now,
            started=self.started,
            seats=[self._seat_view(i, me, now) for i in range(PLAYERS)],
            score=[len(p.waters[1 - i].sunk) for i in range(PLAYERS)],
            to_act=to_act,
            can_deal=self._can_deal(),
            deal_at=self.deal_at,
            events=events_of(self.events),
            me=me,
            tiros=p.config.tiros,
            fleet=p.config.fleet,
            fleet_ships=list(p.config.ships),
            touching=p.config.touching,
            placing=bool(placing),
            turn=p.turn,
            volley=p.volley(p.to_act) if p.to_act is not None else 0,
            assisted=self.assisted,
            winners=[] if p.winner is None else [p.winner],
            finished=self.finished,
        )
        if self.assisted and me is not None and p.to_act == me and not self.finished:
            view.hint = self._hint_for(me)
        return view

    # --- internals ------------------------------------------------------------------

    def _seat_view(self, i: int, me: int | None, now: int) -> NavalSeatView:
        s, w = self.seats[i], self.partida.waters[i]
        shown = w.ready and (i == me or self.finished)  # (N5.5)
        return NavalSeatView(
            seat=i,
            name=s.name,
            character=s.character,
            marker=s.marker,
            kind=s.kind,
            joined=s.joined,
            online=s.online(now),
            ready=w.ready,
            ships=[ship_model(x) for x in w.ships] if shown else None,
            sunk=[ship_model(x) for x in w.sunk],
            hits=[c for c, hit in w.shots.items() if hit],
            water=[c for c, hit in w.shots.items() if not hit],
            clear=sorted(w.clear(self.partida.config.touching)),
        )

    def _hint_for(self, seat: int) -> list[int]:
        """Worked out once a turn: asking again gives the same cells."""
        p = self.partida
        if self._hint[0] != p.turn:
            cells = choose(p.chart(seat), p.volley(seat), NavalLevel.DIFICIL, self.rng)
            self._hint = (p.turn, cells)
        return list(self._hint[1])

    def _moved(self, seat: int) -> None:
        p = self.partida
        self._log_events()
        self._commit(seat)
        if p.finished:
            log.info("game.finished", game_id=self.id, winner=p.winner, turns=p.turn)

    def _log_events(self) -> None:
        """The partida's new events into the table's log (and the step being built)."""
        for e in self.partida.events[self._shown :]:
            self._event(event_view(e), keep=MAX_EVENTS)
        self._shown = len(self.partida.events)


def ship_model(ship: Ship) -> ShipModel:
    return ShipModel(kind=ship.kind, cell=ship.cell, down=ship.down)


def events_of(events: list[EventView]) -> list[NavalEventView]:
    return [e for e in events if isinstance(e, NavalEventView)]


def event_view(e: Event) -> NavalEventView:
    shots = [
        ShotView(cell=s.cell, result=s.result, ship=ship_model(s.ship) if s.ship else None)
        for s in e.shots
    ]
    return NavalEventView(kind=e.kind, seat=e.seat, shots=shots)
