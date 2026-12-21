"""The table platform (app/games/platform.py): seats, tokens, the deal timer, steps and bots,
with a toy game that knows nothing of truco."""

import pickle

import pytest

from app.games import platform, registry
from app.games import session as truco_session
from app.games.characters import Character
from app.games.platform import Conflict, Forbidden, GameError, Seat, TableGame, as_kind
from app.games.schemas import EventView, GameKind, GameView, SeatView


class Count(TableGame):
    """Seats take turns adding one; the hand ends at 3 and the game after two hands."""

    WAIT = 1000
    game = GameKind.TRUCO  # a toy has no kind of its own; the platform only passes it on

    def __init__(self, seats: list[Seat], game_id: str = "count") -> None:
        super().__init__(game_id, seats)
        self.total: int | None = None
        self.turn = 0
        self.hands = 0

    def add(self, token: str) -> GameView:
        with self.lock:
            seat = self._seen(token)
            if self.total is None or seat != self.turn:
                raise GameError("not your turn")
            self._add(seat)
            self._run_bots()
            self._touch()
            return self._view(seat, None, None)

    def _add(self, seat: int) -> None:
        assert self.total is not None
        self.total += 1
        self.turn = (seat + 1) % len(self.seats)
        self._event(EventView(kind="suma", seat=seat), keep=10)
        if self.total == 3:
            self.total, self.hands = None, self.hands + 1
        self._commit(seat)

    @property
    def finished(self) -> bool:
        return self.hands >= 2

    def _can_deal(self) -> bool:
        return self.started and self.total is None and not self.finished

    def _deal_wait_ms(self) -> int:
        return self.WAIT

    def _deal(self) -> None:
        self.total = 0
        self._event(EventView(kind="reparto"), keep=10)
        self._commit(None)
        self._run_bots()

    def _build_view(self, me: int | None, look: int | None, now: int) -> GameView:
        seats = [SeatView.model_construct(seat=i) for i in range(len(self.seats))]
        return GameView.model_construct(
            id=self.id, version=self.version, to_act=self.turn, seats=seats
        )

    def _add_steps(self, view, me, since):
        pass  # the toy's view carries no steps

    def _bot_to_act(self) -> int | None:
        if self.total is None or self.seats[self.turn].kind != "bot":
            return None
        return self.turn

    def _bot_move(self, seat: int) -> bool:
        self._add(seat)
        return True


def human(name: str = "") -> Seat:
    return Seat("human", name, Character.ROCA)


def bot() -> Seat:
    return Seat("bot", "bot", Character.TIBURON, bot="always add")


@pytest.fixture
def clock(monkeypatch):
    now = [1_000_000]
    monkeypatch.setattr(platform, "now_ms", lambda: now[0])
    return now


def test_a_table_needs_a_human_and_bots_need_settings():
    with pytest.raises(GameError):
        Count([bot(), bot()])
    with pytest.raises(GameError):
        Count([human(), Seat("bot", "b", Character.ROCA)])


def test_seats_join_once_and_the_game_starts_when_all_have(clock):
    game = Count([human(), human()])
    first = game.join(0, "Ana")
    assert not game.started and game.deal_at is None
    with pytest.raises(Conflict):
        game.join(0)
    with pytest.raises(Conflict):
        game.join(5)
    game.join(1)
    assert game.started and game.seats[0].name == "Ana"
    assert game.deal_at == clock[0] + Count.WAIT
    assert game.seat_for(first) == 0
    with pytest.raises(Forbidden):
        game.seat_for("nobody")


def test_the_table_deals_when_its_wait_is_over_and_bots_play_at_once(clock):
    game = Count([human(), bot()])
    token = game.join(0)
    assert not game.tick(clock[0] + Count.WAIT - 1)
    assert game.tick(clock[0] + Count.WAIT)
    game.add(token)  # 1, then the bot: 2
    assert game.total == 2 and game.turn == 0
    game.add(token)  # 3: the hand is over, and the table waits to deal again
    assert game.total is None and game.deal_at == clock[0] + Count.WAIT
    kinds = [e.kind for e in game.events]
    assert kinds == ["reparto", "suma", "suma", "suma"]
    assert [s.seat for s in game.steps] == [None, None, 0, 1, 0]


def test_the_host_frees_a_seat_and_presence_is_stamped(clock):
    game = Count([human(), human()])
    token = game.join(0)
    with pytest.raises(Forbidden):
        game.reset_seat("wrong", 0)
    clock[0] += 5
    game.view(token)
    assert game.seats[0].last_seen_ms == clock[0]
    game.reset_seat(game.host_token, 0)
    with pytest.raises(Forbidden):
        game.view(token)
    game.join(0)


def test_a_stored_game_drops_its_steps_and_lock(clock):
    game = Count([human()])
    game.join(0)
    copy = pickle.loads(pickle.dumps(game))  # noqa: S301
    assert copy.steps == [] and copy.next_step == game.next_step
    with copy.lock:
        pass


def test_games_stored_before_the_split_still_find_their_seats_and_steps():
    # Pickles name the class where it was defined then: app.games.session.
    assert truco_session.Seat is Seat
    assert truco_session.Step is platform.Step
    assert issubclass(truco_session.GameSession, TableGame)


def test_the_registry_stores_and_runs_any_table_game(client, clock):
    game = registry.create(lambda game_id: Count([human(), bot()], game_id))
    token = registry.run(game.id, lambda g: g.join(0))
    registry.run(game.id, lambda g: g.tick(platform.now_ms() + Count.WAIT))
    registry.run(game.id, lambda g: as_kind(g, Count).add(token))
    stored = registry.run(game.id, lambda g: g)
    assert isinstance(stored, Count) and stored.total == 2 and stored.version == game.version + 3
    # Truco's own moves don't apply to another game's table.
    act = {"action": {"kind": "me_voy_al_mazo"}}
    res = client.post(f"/api/games/{game.id}/act", json=act, headers={"X-Seat-Token": token})
    assert res.status_code == 404
