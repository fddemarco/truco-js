"""A match of checkers at the table: `app.checkers`' `Match` played by the platform's seats.

Every human seat holds a token; server bots (a `CheckersLevel` each) move as soon as it is their
turn. Nothing is hidden: everyone sees the same board, and only who is to move gets the moves
they may make. Rules cited as (D6.2) are in `docs/rulebook-checkers.md`.
"""

import random

import structlog

from app.checkers.board import KING, Move
from app.checkers.bots import CheckersLevel, choose, huff
from app.checkers.game import PLAYERS, CheckersError, Config, Event, Match
from app.games.characters import CHARACTER_NAMES, assign_characters
from app.games.checkers.schemas import (
    CheckersCreate,
    CheckersEventView,
    CheckersMoveView,
    CheckersPieceView,
    CheckersPlay,
    CheckersSeatView,
    CheckersStepView,
    CheckersView,
)
from app.games.platform import GameError, Seat, TableGame
from app.games.table_schemas import EventView, GameSpeed

log = structlog.get_logger("game")

MAX_EVENTS = 60  # the table's event log
KEPT_STEPS = 24  # the last moves a player who comes back can still see


def config(body: CheckersCreate) -> Config:
    return Config(body.capture)


def seats(body: CheckersCreate) -> list[Seat]:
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


class CheckersSession(TableGame[CheckersView]):
    """A match of checkers at the table."""

    game = "checkers"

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
        if any(s.kind == "bot" and not isinstance(s.bot, CheckersLevel) for s in seats):
            raise GameError("every bot needs its level")
        super().__init__(game_id, seats, speed)
        self.rng = rng or random.Random()
        self.match = Match(config, self.rng)
        self.assisted = assisted
        self._shown = 0  # the match's events already in the table's log
        self._hint: tuple[int, Move | None] = (-1, None)  # the turn it is for, and the move

    # --- requests -------------------------------------------------------------------

    def play(self, token: str, move: CheckersPlay) -> CheckersView:
        """The token's seat moves, or huffs a piece; a bot after it plays too."""
        with self.lock:
            seat = self._seen(token)
            self._check_running()
            self._check_unfinished()
            try:
                if move.kind == "play":
                    self.match.play(seat, move.path)
                elif move.cell is None:
                    raise GameError("say which piece to huff")
                else:
                    self.match.huff(seat, move.cell)
            except CheckersError as e:
                raise GameError(str(e)) from e
            self._moved(seat)
            self._run_bots()
            self._touch()
            return self._view(seat, None, move.since)

    # --- the platform's hooks ---------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.ended is not None or self.match.finished

    def describe(self) -> str:
        p = self.match
        signs = {0: ".", 1: "w", 2: "W", -1: "b", -2: "B"}
        rows = ["".join(signs[x] for x in p.board[i : i + 8]) for i in range(0, 64, 8)]
        return "\n".join(
            [
                super().describe(),
                f"{p.config}, turn {p.turn}, white: seat {p.white}, to act: {p.to_act}, "
                f"quiet: {p.quiet}/{p.quiet_limit}, huffable: {p.huffable}, end: {p.end}",
                *(f"  {8 - i} {row}" for i, row in enumerate(rows)),
                "    abcdefgh",
            ]
        )

    def _can_deal(self) -> bool:
        return self.started and not self.match.dealt and not self.finished

    def _deal_wait_ms(self) -> int:
        return 0

    def _deal(self) -> None:
        self.deal_at = None
        self.match.deal()
        self._log_events()
        self._commit(None)
        log.info("game.dealt", game_id=self.id)
        self._run_bots()

    def _bot_to_act(self) -> int | None:
        seat = self.match.to_act
        return seat if seat is not None and self.seats[seat].kind == "bot" else None

    def _bot_move(self, seat: int) -> bool:
        """A bot huffs a piece if there is one, or moves; one that fails is logged and makes
        its first legal move."""
        p = self.match
        level, side = self.seats[seat].bot, p.side(seat)
        moves = p.moves()
        try:
            cell = huff(p.board, side, p.huffable, level, self.rng)
            if cell is None and not moves:
                cell = p.huffable[0]  # shut in: this is all it can do
            if cell is not None:
                p.huff(seat, cell)
            else:
                p.play(seat, choose(p.board, side, level, self.rng, moves, p.seen).path)
        except Exception:
            log.exception("game.bot_failed", game_id=self.id, seat=seat)
            if not moves:
                return False
            p.play(seat, moves[0].path)
        self._moved(seat)
        return True

    def _commit(self, seat: int | None) -> None:
        super()._commit(seat)
        # A match has one deal, so what is kept is the last moves instead of the last hands.
        self.deal_step = max(self._next_step - KEPT_STEPS, 0)
        self.previous_deal_step = max(self.deal_step - KEPT_STEPS, 0)

    def _add_steps(self, view: CheckersView, me: int | None, since: int | None) -> None:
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
            CheckersStepView(
                index=s.index, seat=s.seat, events=events_of(s.events), view=s.views[me]
            )
            for s in steps[start:]
        ]

    def _build_view(self, me: int | None, look: int | None, now: int) -> CheckersView:
        p = self.match
        mine = me is not None and p.to_act == me and not self.finished
        start = 12 if p.dealt else 0
        view = CheckersView(
            id=self.id,
            version=self.version,
            server_ms=now,
            started=self.started,
            seats=[self._seat_view(i, now) for i in range(PLAYERS)],
            score=[start - p.count(1 - i) for i in range(PLAYERS)],
            to_act=p.to_act,
            can_deal=self._can_deal(),
            deal_at=self.deal_at,
            events=events_of(self.events),
            me=me,
            capture=p.config.capture,
            pieces=[
                CheckersPieceView(
                    id=p.ids[cell],
                    seat=p.white if piece > 0 else 1 - p.white,
                    cell=cell,
                    king=abs(piece) == KING,
                )
                for cell, piece in enumerate(p.board)
                if piece
            ],
            moves=[move_view(m) for m in p.moves()] if mine else [],
            huffable=list(p.huffable),
            turn=p.turn,
            quiet_left=max(p.quiet_limit - p.quiet, 0),
            assisted=self.assisted,
            winners=[] if p.winner is None else [p.winner],
            end=p.end,
            finished=self.finished,
        )
        if self.assisted and mine and me is not None:
            hint = self._hint_for(me)
            view.hint = move_view(hint) if hint else None
        return view

    # --- internals ------------------------------------------------------------------

    def _seat_view(self, i: int, now: int) -> CheckersSeatView:
        s, p = self.seats[i], self.match
        own = [x for x in p.board if x * p.side(i) > 0]
        return CheckersSeatView(
            seat=i,
            name=s.name,
            character=s.character,
            marker=s.marker,
            kind=s.kind,
            joined=s.joined,
            online=s.online(now),
            white=p.dealt and p.white == i,
            pieces=len(own),
            checkers=sum(abs(x) == KING for x in own),
        )

    def _hint_for(self, seat: int) -> Move | None:
        """Worked out once a position: asking again gives the same move."""
        p = self.match
        now = len(p.events)
        if self._hint[0] != now:
            moves = p.moves()
            rng = random.Random(now)
            best = choose(p.board, p.side(seat), CheckersLevel.HARD, rng, moves, p.seen)
            self._hint = (now, best)
        return self._hint[1]

    def _moved(self, seat: int) -> None:
        p = self.match
        self._log_events()
        self._commit(seat)
        if p.finished:
            log.info("game.finished", game_id=self.id, winner=p.winner, end=p.end, turns=p.turn)

    def _log_events(self) -> None:
        """The match's new events into the table's log (and the step being built)."""
        for e in self.match.events[self._shown :]:
            self._event(event_view(e), keep=MAX_EVENTS)
        self._shown = len(self.match.events)


def move_view(move: Move) -> CheckersMoveView:
    return CheckersMoveView(path=list(move.path), taken=list(move.taken))


def events_of(events: list[EventView]) -> list[CheckersEventView]:
    return [e for e in events if isinstance(e, CheckersEventView)]


def event_view(e: Event) -> CheckersEventView:
    return CheckersEventView(
        kind=e.kind,
        seat=e.seat,
        path=list(e.move.path) if e.move else None,
        taken=list(e.move.taken) if e.move else [],
        crowned=e.crowned,
        cell=e.cell,
        end=e.end,
    )
