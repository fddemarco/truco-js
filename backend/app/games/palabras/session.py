"""A partida of the word game at the table: `app.palabras`'s `Partida` played by the platform's
seats.

Every human seat holds a token; server bots (a `PalabrasLevel` each) play as soon as it is their
turn. The tiles are dealt once, so there is no wait between hands. Rules cited as (P4.2) are in
`docs/reglamento-palabras.md`.
"""

import random

import structlog

from app.games.characters import CHARACTER_NAMES, assign_characters
from app.games.palabras.schemas import (
    PalabrasCreate,
    PalabrasHintView,
    PalabrasPlay,
    PalabrasSeatView,
    PalabrasStepView,
    PalabrasView,
    PlacedTile,
    WordPlayView,
    WordView,
)
from app.games.platform import GameError, Seat, TableGame
from app.games.table_schemas import EventView, GameKind, GameSpeed
from app.palabras.board import PalabrasError, Placed
from app.palabras.bots import PalabrasLevel, choose
from app.palabras.game import QUIET_ROUNDS, Config, Event, Partida

log = structlog.get_logger("game")

MAX_EVENTS = 40  # the table's event log
KEPT_ROUNDS = 2  # rounds of steps a player who comes back can see played again


def config(body: PalabrasCreate) -> Config:
    return Config(len(body.seats), body.lengua)


def seats(body: PalabrasCreate) -> list[Seat]:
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


def tiles_view(placed: tuple[Placed, ...]) -> list[PlacedTile]:
    return [PlacedTile(row=p.row, col=p.col, letter=p.letter, comodin=p.comodin) for p in placed]


class PalabrasSession(TableGame[PalabrasView]):
    """A partida of the word game at the table."""

    game = GameKind.PALABRAS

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
        if any(s.kind == "bot" and not isinstance(s.bot, PalabrasLevel) for s in seats):
            raise GameError("every bot needs its level")
        super().__init__(game_id, seats, speed)
        self.rng = rng or random.Random()
        self.partida = Partida(config, self.rng)
        self.assisted = assisted
        self._shown = 0  # the partida's events already in the table's log
        self._last_play: WordPlayView | None = None
        self._hint: tuple[int, PalabrasHintView] | None = None  # the turn it is for, and it

    # --- requests -------------------------------------------------------------------

    def play(self, token: str, move: PalabrasPlay) -> PalabrasView:
        """The token's seat plays a word, changes tiles or passes; the bots after it play too."""
        with self.lock:
            seat = self._seen(token)
            self._check_running()
            self._check_unfinished()
            if not self.partida.dealt:
                raise GameError("the tiles haven't been dealt")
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
                f"in {p.config.lengua}, scores {p.scores}, bag {len(p.bag)}, turn {p.turn}, "
                f"to act: {p.to_act}, turns without a word: {p.quiet}",
                *(f"  seat {i} holds {''.join(rack)}" for i, rack in enumerate(p.racks)),
                *(f"  {line}" for line in p.board.lines()),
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
        """A bot plays; one that fails is logged and passes."""
        p = self.partida
        try:
            choice = choose(p, seat, self.seats[seat].bot, self.rng)
            if choice.play is not None:
                p.play(seat, choice.play.placed)
            elif choice.change:
                p.swap(seat, choice.change)
            else:
                p.skip(seat)
        except Exception:
            log.exception("game.bot_failed", game_id=self.id, seat=seat)
            p.skip(seat)
        self._moved(seat)
        return True

    def _commit(self, seat: int | None) -> None:
        super()._commit(seat)
        # A partida has one deal, so what is kept is the last rounds instead of the last hands.
        rounds = KEPT_ROUNDS * len(self.seats)
        self.deal_step = max(self._next_step - rounds, 0)
        self.previous_deal_step = max(self.deal_step - rounds, 0)

    def _add_steps(self, view: PalabrasView, me: int | None, since: int | None) -> None:
        steps = self.steps
        if since is not None:
            start = next((i for i, s in enumerate(steps) if s.index > since), len(steps))
        else:
            # Arriving: the plays since the viewer's last one, from the table before them.
            mine = [i for i, s in enumerate(steps) if me is not None and s.seat == me]
            start = (mine[-1] if mine else 0) + 1
            if me is None or not self.partida.dealt or start >= len(steps):
                return
            view.base = steps[start - 1].views[me]
        view.steps = [
            PalabrasStepView(index=s.index, seat=s.seat, events=s.events, view=s.views[me])
            for s in steps[start:]
        ]

    def _build_view(self, me: int | None, look: int | None, now: int) -> PalabrasView:
        p = self.partida
        over = p.adjustments
        view = PalabrasView(
            id=self.id,
            version=self.version,
            server_ms=now,
            started=self.started,
            seats=[
                PalabrasSeatView(
                    seat=i,
                    name=s.name,
                    character=s.character,
                    marker=s.marker,
                    kind=s.kind,
                    joined=s.joined,
                    online=s.online(now),
                    tiles=len(p.racks[i]),
                    score=p.scores[i],
                    left=list(p.racks[i]) if over is not None else [],
                    adjustment=over[i] if over is not None else 0,
                )
                for i, s in enumerate(self.seats)
            ],
            score=list(p.scores),
            to_act=p.to_act,
            can_deal=self._can_deal(),
            deal_at=self.deal_at,
            events=list(self.events),
            me=me,
            lengua=p.config.lengua,
            rows=p.board.lines(),
            bag=len(p.bag),
            my_rack=list(p.racks[me]) if me is not None else [],
            turn=p.turn,
            quiet=p.quiet,
            quiet_limit=QUIET_ROUNDS * p.config.players,
            last_play=self._last_play,
            assisted=self.assisted,
            winners=p.winners,
            finished=self.finished,
        )
        if self.assisted and me is not None and p.to_act == me and not self.finished:
            view.hint = self._hint_for(me)
        return view

    # --- internals ------------------------------------------------------------------

    def _hint_for(self, seat: int) -> PalabrasHintView:
        """The hint of this turn, searched once: every later view of the turn has the same."""
        turn = self.partida.turn
        if self._hint is None or self._hint[0] != turn:
            # Its own dice: a hint never moves the partida's.
            rng = random.Random(f"{self.id}:{turn}")
            choice = choose(self.partida, seat, PalabrasLevel.DIFICIL, rng)
            hint = PalabrasHintView(change=list(choice.change))
            if choice.play is not None:
                hint.word, hint.points = choice.play.word, choice.play.points
                hint.tiles = tiles_view(choice.play.placed)
            self._hint = (turn, hint)
        return self._hint[1]

    def _move(self, seat: int, move: PalabrasPlay) -> None:
        p = self.partida
        try:
            if move.kind == "jugar":
                p.play(seat, [Placed(t.row, t.col, t.letter, t.comodin) for t in move.tiles])
            elif move.kind == "cambiar":
                p.swap(seat, move.letters)
            else:
                p.skip(seat)
        except PalabrasError as e:
            raise GameError(str(e)) from e
        self._moved(seat)

    def _moved(self, seat: int) -> None:
        p = self.partida
        self._log_events()
        self._commit(seat)
        if p.finished:
            log.info("game.finished", game_id=self.id, winners=p.winners, scores=p.scores)

    def _log_events(self) -> None:
        """The partida's new events into the table's log (and the step being built)."""
        for e in self.partida.events[self._shown :]:
            self._event(self._event_view(e), keep=MAX_EVENTS)
        self._shown = len(self.partida.events)

    def _event_view(self, e: Event) -> EventView:
        view = EventView(kind=e.kind, seat=e.seat, number=e.number)
        if e.points:
            view.points = list(e.points)
        if e.play is not None and e.seat is not None:
            view.words = [w.text for w in e.play.words]
            view.points = [e.play.points]
            self._last_play = WordPlayView(
                seat=e.seat,
                tiles=tiles_view(e.play.placed),
                words=[WordView(word=w.text, points=w.points) for w in e.play.words],
                points=e.play.points,
                full_rack=e.play.full_rack,
            )
        return view
