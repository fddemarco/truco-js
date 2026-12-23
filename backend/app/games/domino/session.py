"""A dominó partida at the table: `app.domino`'s `Partida` played by the platform's seats.

Every human seat holds a token; server bots (a `DominoLevel` each) play as soon as it is
their turn. A seat that can neither play nor draw has nothing to decide, so the table passes
for it, person or bot (D5.5). A hand ends in dominó or cierre, scored at once; the table
deals the next one by itself after a wait (`deal_at`). Rules cited as (D5.2) are in
`docs/reglamento-domino.md`.
"""

import random

import structlog

from app.domino.bots import DominoLevel, choose
from app.domino.game import (
    PASAR,
    ROBAR,
    Config,
    DominoError,
    Event,
    Hand,
    Move,
    Partida,
    Side,
)
from app.domino.tiles import Tile, tile
from app.games.characters import CHARACTER_NAMES, assign_characters
from app.games.domino.schemas import (
    DominoCreate,
    DominoEventView,
    DominoHandResultView,
    DominoMoveView,
    DominoPlay,
    DominoSeatView,
    DominoStepView,
    DominoView,
    TileModel,
)
from app.games.platform import GameError, Seat, Step, TableGame
from app.games.table_schemas import EventView, GameSpeed

log = structlog.get_logger("game")

# The wait after a hand before the next deal (ms), by speed: time to read the points.
DEAL_WAIT_MS: dict[GameSpeed, int] = {"normal": 6000, "fast": 5000, "instant": 0}
# How long the table shows each move (ms), by its event: the beats of the frontend's
# `lib/domino/session.svelte.ts`, thinking included.
SHOW_MS = {"jugar": 1200, "robar": 450, "pasar": 900}
SHOW_END_MS = 1500  # the last tile, before the points cover the line
MAX_EVENTS = 40  # the table's event log


def config(body: DominoCreate) -> Config:
    return Config(body.format, body.target)


def seats(body: DominoCreate) -> list[Seat]:
    """The table's seats from a create request: characters without repeats, names
    defaulted, one per player of the format."""
    players = config(body).players
    if len(body.seats) != players:
        raise GameError(f"{body.format} needs {players} seats")
    characters = assign_characters([s.character for s in body.seats])
    out = []
    for i, (s, character) in enumerate(zip(body.seats, characters, strict=True)):
        if s.kind == "bot":
            name = s.name.strip() or CHARACTER_NAMES[character]
            out.append(Seat("bot", name, character, s.level, marker=s.marker))
        else:
            out.append(Seat("human", s.name.strip() or f"Jugador {i + 1}", character))
    return out


def tile_model(t: Tile | tuple[int, int]) -> TileModel:
    return TileModel(a=t[0], b=t[1])


def move_view(move: Move) -> DominoMoveView:
    assert move.kind != "pasar"
    shown = tile_model(move.tile) if move.tile is not None else None
    return DominoMoveView(kind=move.kind, tile=shown, side=move.side)


class DominoSession(TableGame[DominoView]):
    """A dominó partida at the table."""

    game = "domino"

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
        if any(s.kind == "bot" and not isinstance(s.bot, DominoLevel) for s in seats):
            raise GameError("every dominó bot needs its level")
        super().__init__(game_id, seats, speed)
        self.config = config
        self.rng = rng or random.Random()
        self.partida = Partida(config, self.rng)
        self.assisted = assisted
        self._shown = 0  # the current hand's events already in the table's log
        self._last_hand: DominoHandResultView | None = None

    # --- requests -------------------------------------------------------------------

    def play(self, token: str, body: DominoPlay) -> DominoView:
        """The token's seat plays a tile or draws; the bots after it play too."""
        with self.lock:
            seat = self._seen(token)
            self._check_running()
            hand = self.partida.hand
            if hand is None or hand.finished:
                raise GameError("no hand is being played")
            if body.kind == "robar":
                move = ROBAR
            elif body.tile is None:
                raise GameError("jugar needs the tile")
            else:
                # The salida has no sides yet.
                side = (body.side if hand.line else None) or Side.DERECHA
                move = Move("jugar", tile(body.tile.a, body.tile.b), side)
            self._play(seat, move)
            self._run_bots()
            self._touch()
            return self._view(seat, None, body.since)

    # --- the platform's hooks ---------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.ended is not None or self.partida.finished

    def _side(self, seat: int) -> int:
        return self.config.team_of(seat)

    def describe(self) -> str:
        p = self.partida
        out = [super().describe(), f"score {p.score} (target {p.config.target})"]
        hand = p.hand
        if hand is not None:
            out.append(f"line {hand.line}, first {hand.first}, pozo {len(hand.pozo)}")
            for i, tiles in enumerate(hand.hands):
                lacks = sorted(hand.lacks[i])
                out.append(f"  seat {i} holds {[str(t) for t in tiles]}, lacks {lacks}")
            out.append(f"opener: {hand.opener}, to act: {hand.to_act}")
        return "\n".join(out)

    def _can_deal(self) -> bool:
        hand = self.partida.hand
        return self.started and (hand is None or hand.finished) and not self.finished

    def _deal_wait_ms(self) -> int:
        """The time to read the points, after the moves still to be shown: bots and passes can
        play out the rest of a hand in the request of a person's last move."""
        if self.partida.hand is None or self.speed == "instant":
            return 0
        pending = SHOW_END_MS
        for step in reversed(self.steps):
            kind = step.events[0].kind if step.events else ""
            person = step.seat is not None and self.seats[step.seat].kind == "human"
            if kind not in SHOW_MS or (person and kind != "pasar"):
                break
            pending += SHOW_MS[kind]
        return DEAL_WAIT_MS[self.speed] + pending

    def _deal(self) -> None:
        self.deal_at = None
        hand = self.partida.deal()
        self._shown = 0
        self._log_events()
        self._commit(None)
        self.previous_deal_step, self.deal_step = self.deal_step, self._next_step - 1
        log.info(
            "game.dealt",
            game_id=self.id,
            hand_number=len(self.partida.history) + 1,
            opener=hand.opener,
        )
        self._run_bots()

    def _bot_to_act(self) -> int | None:
        """A bot with the turn, or anyone who can only pass: the table does it."""
        hand = self.partida.hand
        if hand is None or hand.to_act is None:
            return None
        seat = hand.to_act
        passes = hand.legal(seat) == [PASAR]
        return seat if passes or self.seats[seat].kind == "bot" else None

    def _bot_move(self, seat: int) -> bool:
        """A bot plays; one that fails is logged and plays its first legal move."""
        hand = self.partida.hand
        assert hand is not None
        legal = hand.legal(seat)
        if legal == [PASAR]:
            self._play(seat, PASAR)
            return True
        try:
            move = choose(hand, seat, self.seats[seat].bot, self.rng)
        except Exception:
            log.exception("game.bot_failed", game_id=self.id, seat=seat)
            move = legal[0]
        self._play(seat, move)
        return True

    def _add_steps(self, view: DominoView, me: int | None, since: int | None) -> None:
        hand = self.partida.hand
        steps, view.base = self._steps_since(me, since, hand is not None and not hand.finished)
        view.steps = [_step_view(s, me) for s in steps]

    def _build_view(self, me: int | None, look: int | None, now: int) -> DominoView:
        p, config = self.partida, self.config
        hand = p.hand
        view = DominoView(
            id=self.id,
            version=self.version,
            server_ms=now,
            started=self.started,
            seats=[
                DominoSeatView(
                    seat=i,
                    name=s.name,
                    character=s.character,
                    marker=s.marker,
                    kind=s.kind,
                    joined=s.joined,
                    online=s.online(now),
                    team=config.team_of(i),
                    tiles=len(hand.hands[i]) if hand is not None else 0,
                    lacks=sorted(hand.lacks[i]) if hand is not None else [],
                )
                for i, s in enumerate(self.seats)
            ],
            score=list(p.score),
            to_act=hand.to_act if hand is not None else None,
            can_deal=self._can_deal(),
            deal_at=self.deal_at,
            events=[e for e in self.events if isinstance(e, DominoEventView)],
            me=me,
            format=config.format,
            target=config.target,
            teams=config.teams,
            hand_number=len(p.history) + int(hand is not None and hand.result is None),
            winner=p.winner,
            finished=self.finished,
            assisted=self.assisted,
            last_hand=self._last_hand,
        )
        if hand is not None:
            view.opener = hand.opener
            view.line = [tile_model(t) for t in hand.line]
            view.first = hand.first
            view.pozo = len(hand.pozo)
            view.drawable = hand.drawable
            if hand.salida is not None and not hand.line:
                view.salida = tile_model(hand.salida)
            if me is not None:
                view.my_tiles = [tile_model(t) for t in hand.hands[me]]
            if me is not None and self.ended is None:
                view.moves = [move_view(m) for m in hand.legal(me) if m != PASAR]
                if self.assisted and view.moves and self.seats[me].kind == "human":
                    view.hint = move_view(choose(hand, me, DominoLevel.DIFICIL, self._hint_rng()))
        return view

    # --- internals ------------------------------------------------------------------

    def _hint_rng(self) -> random.Random:
        """A hint's own dice, seeded by the table's version: the same view gives the same
        hint, and the partida's rng (the deals) is never touched."""
        return random.Random(f"{self.id}:{self.version}")

    def _play(self, seat: int, move: Move) -> None:
        hand = self.partida.hand
        assert hand is not None
        try:
            hand.play(seat, move)
        except DominoError as e:
            raise GameError(str(e)) from e
        self._log_events()
        if hand.finished:
            self._close(hand)
        self._commit(seat)

    def _close(self, hand: Hand) -> None:
        result = hand.result
        assert result is not None
        self._last_hand = DominoHandResultView(
            out=result.out,
            winner=result.winner,
            points=list(result.points),
            left=[[tile_model(t) for t in tiles] for tiles in result.left],
        )
        self.partida.close()
        p = self.partida
        log.info("game.hand_counted", game_id=self.id, points=list(result.points))
        if p.finished:
            self._event(DominoEventView(kind="resultado", points=list(p.score), team=p.winner))
            log.info("game.finished", game_id=self.id, winner=p.winner, score=list(p.score))

    def _log_events(self) -> None:
        """The hand's new events into the table's log (and the step being built)."""
        hand = self.partida.hand
        assert hand is not None
        for e in hand.events[self._shown :]:
            self._event(_event_view(e))
        self._shown = len(hand.events)

    def _event(self, event: EventView) -> None:  # type: ignore[override]
        super()._event(event, keep=MAX_EVENTS)


def _event_view(e: Event) -> DominoEventView:
    return DominoEventView(
        kind=e.kind,
        seat=e.seat,
        tile=tile_model(e.tile) if e.tile is not None else None,
        side=e.side,
        points=list(e.points) if e.points else None,
        team=e.team,
    )


def _step_view(step: Step[DominoView], me: int | None) -> DominoStepView:
    events = [e for e in step.events if isinstance(e, DominoEventView)]
    return DominoStepView(index=step.index, seat=step.seat, events=events, view=step.views[me])
