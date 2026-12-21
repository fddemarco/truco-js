"""Games live in the database only: every request loads, acts and saves (optimistically), the
table deals on requests, presence writes are throttled, idle games are swept."""

import pickle
from datetime import UTC, datetime, timedelta

import pytest
from sqlmodel import Session, select
from structlog.testing import capture_logs

from app.db import get_engine
from app.games import registry
from app.games.platform import Conflict, Forbidden, NotFound
from app.games.session import GameSession
from app.models import GameRecord, GameStep
from app.signing import seal
from app.truco.config import GameConfig, RuleMode
from tests.test_session import seats


def create_game(config: GameConfig, seats: list) -> GameSession:
    """A truco game stored by the registry, as the create route makes it."""
    return registry.create(lambda game_id: GameSession(game_id, config, seats))


def load(game_id: str) -> GameSession | None:
    """The game as stored (read only: nothing is dealt or saved)."""
    with Session(get_engine()) as db:
        loaded = registry._load(db, game_id, None)
        return loaded.game if loaded else None


def records() -> dict[str, GameRecord]:
    with Session(get_engine()) as db:
        return {r.id: r for r in db.exec(select(GameRecord)).all()}


def step_indexes(game_id: str) -> list[int]:
    with Session(get_engine()) as db:
        rows = db.exec(select(GameStep.index).where(GameStep.game_id == game_id)).all()
    return sorted(rows)


def into_a_mano(game_id: str, humans: int) -> list[str]:
    tokens = [registry.run(game_id, lambda g, s=s: g.join(s)) for s in range(humans)]
    assert registry.run(game_id, lambda g: g.tick(g.deal_at))
    return tokens


@pytest.mark.parametrize("mode", list(RuleMode))
def test_a_game_goes_on_across_requests(data_dir, mode):
    game = create_game(GameConfig(mode=mode), seats(humans=6))
    tokens = into_a_mano(game.id, 6)
    seat = load(game.id).match.hand.to_act
    before = registry.run(game.id, lambda g: g.view(tokens[seat]))

    def play(g: GameSession):
        action = next(a for a in g.match.actions_for(seat) if a.kind == "jugar")
        return g.act(tokens[seat], action, since=before.step)

    after = registry.run(game.id, play, since=before.step)
    # Steps keep counting, and the next request still has the ones it asks for.
    assert [s.index for s in after.steps] == [before.step + 1]
    again = registry.run(game.id, lambda g: g.view(tokens[seat], since=before.step), before.step)
    assert [s.index for s in again.steps] == [before.step + 1]
    assert again.version == after.version


def test_an_unknown_game_is_not_found(data_dir):
    with pytest.raises(NotFound):
        registry.run("nope", lambda g: g.view())


def test_a_refused_move_saves_nothing(data_dir):
    game = create_game(GameConfig(), seats())
    revision = records()[game.id].revision
    with pytest.raises(Forbidden):
        registry.run(game.id, lambda g: g.act("bad token", None))
    assert records()[game.id].revision == revision


def test_a_save_that_lost_the_race_runs_again(data_dir):
    game = create_game(GameConfig(), seats(humans=2))
    calls = []

    def join(g: GameSession) -> str:
        calls.append(g.version)
        if len(calls) == 1:  # another request joins seat 1 meanwhile
            registry.run(game.id, lambda other: other.join(1))
        return g.join(0)

    with capture_logs() as logs:
        registry.run(game.id, join)
    assert calls == [0, 1]  # the second run saw the other join
    assert any(e["event"] == "game.save_conflict" for e in logs)
    stored = load(game.id)
    assert stored.seats[0].joined and stored.seats[1].joined


def test_a_table_that_keeps_changing_is_a_conflict(data_dir):
    game = create_game(GameConfig(), seats(humans=6))

    def busy(g: GameSession) -> None:
        free = next(i for i, s in enumerate(g.seats) if not s.joined)
        registry.run(game.id, lambda other: other.join(free))
        g.join(free + 1)

    with pytest.raises(Conflict):
        registry.run(game.id, busy)


def test_a_request_after_the_wait_deals_and_saves(data_dir, monkeypatch):
    game = create_game(GameConfig(), seats())
    registry.run(game.id, lambda g: g.join(0))
    deal_at = load(game.id).deal_at
    assert deal_at is not None
    assert registry.run(game.id, lambda g: g.match.hand) is None  # not yet
    monkeypatch.setattr(registry, "now_ms", lambda: deal_at)
    registry.run(game.id, lambda g: g.view())  # a spectator's poll is enough
    stored = load(game.id)
    assert stored.match.history or stored.match.hand is not None


def test_presence_is_saved_only_once_it_moved_enough(data_dir, monkeypatch):
    now = [1_000_000]
    monkeypatch.setattr("app.games.platform.now_ms", lambda: now[0])
    game = create_game(GameConfig(), seats(humans=2))
    token = registry.run(game.id, lambda g: g.join(0))
    joined = load(game.id).seats[0].last_seen_ms
    now[0] += registry.PRESENCE_SAVE_MS - 1
    registry.run(game.id, lambda g: g.view(token))
    assert load(game.id).seats[0].last_seen_ms == joined
    now[0] += 1
    registry.run(game.id, lambda g: g.view(token))
    assert load(game.id).seats[0].last_seen_ms == now[0]


def test_a_poll_stamping_presence_never_makes_a_move_run_again(data_dir, monkeypatch):
    # Every player's poll stamps their seat every few seconds. A move being saved at that
    # moment used to lose the race and run again from scratch: seconds of lag at the table.
    now = [1_000_000]
    monkeypatch.setattr("app.games.platform.now_ms", lambda: now[0])
    monkeypatch.setattr(registry, "now_ms", lambda: now[0])
    # Every seat human: no bot is due to move when time jumps, so only the stamp races.
    game = create_game(GameConfig(), seats(humans=6))
    tokens = into_a_mano(game.id, humans=6)  # nothing to deal for a while
    now[0] += registry.PRESENCE_SAVE_MS
    calls = []

    def join_in_the_middle_of_a_poll(g: GameSession) -> None:
        calls.append(g.version)
        if len(calls) == 1:  # seat 1's poll stamps its presence meanwhile
            registry.run(game.id, lambda other: other.view(tokens[1]))
        g._touch()  # a move: the game changed

    with capture_logs() as logs:
        registry.run(game.id, join_in_the_middle_of_a_poll)
    assert len(calls) == 1
    assert not any(e["event"] == "game.save_conflict" for e in logs)


def test_a_presence_stamp_that_lost_to_a_move_is_dropped_not_retried(data_dir, monkeypatch):
    now = [1_000_000]
    monkeypatch.setattr("app.games.platform.now_ms", lambda: now[0])
    monkeypatch.setattr(registry, "now_ms", lambda: now[0])
    # Every seat human: no bot is due to move when time jumps, so only the stamp races.
    game = create_game(GameConfig(), seats(humans=6))
    tokens = into_a_mano(game.id, humans=6)  # nothing to deal for a while
    now[0] += registry.PRESENCE_SAVE_MS
    version = load(game.id).version
    calls = []

    def poll_while_a_move_lands(g: GameSession) -> None:
        calls.append(g.version)
        if len(calls) == 1:
            registry.run(game.id, lambda other: other._touch())  # a move saved meanwhile
        g.view(tokens[0])

    with capture_logs() as logs:
        registry.run(game.id, poll_while_a_move_lands)
    assert len(calls) == 1  # the poll answered once
    assert not any(e["event"] == "game.save_conflict" for e in logs)
    assert load(game.id).version == version + 1  # the move was kept


def test_only_the_last_manos_steps_are_kept(data_dir):
    game = create_game(GameConfig(), seats())  # seat 0 human, bots elsewhere
    token = registry.run(game.id, lambda g: g.join(0))

    def advance(g: GameSession) -> None:
        if g.match.hand is None:
            g.tick(g.deal_at)
        else:
            g.act(token, g.match.actions_for(0)[0])

    deals: list[int] = []
    for _ in range(500):
        registry.run(game.id, advance)
        stored = load(game.id)
        if stored.match.finished:
            break
        if stored.deal_step is not None and stored.deal_step not in deals:
            deals.append(stored.deal_step)
        if len(deals) == 3:
            break
    assert len(deals) == 3
    # The step before the previous deal is the oldest one left.
    assert step_indexes(game.id)[0] == deals[1] - 1


def test_a_row_that_no_longer_loads_is_dropped(data_dir):
    game = create_game(GameConfig(), seats())
    with Session(get_engine()) as db:
        record = db.get(GameRecord, game.id)
        record.state = seal({"not": "a game"})
        db.add(record)
        db.commit()
    with capture_logs() as logs, pytest.raises(NotFound):
        registry.run(game.id, lambda g: g.view())
    assert any(e["event"] == "game.restore_failed" for e in logs)
    assert game.id not in records()


RAN: list[str] = []


def _ran(what: str) -> None:
    RAN.append(what)


class Payload:
    """Unpickling this calls `_ran`: what a row forged in the database would do."""

    def __reduce__(self):
        return (_ran, ("payload",))


def test_a_forged_game_row_is_never_unpickled(data_dir):
    game = create_game(GameConfig(), seats())
    with Session(get_engine()) as db:
        record = db.get(GameRecord, game.id)
        record.state = pickle.dumps(Payload())
        db.add(record)
        db.commit()
    with capture_logs() as logs, pytest.raises(NotFound):
        registry.run(game.id, lambda g: g.view())
    assert RAN == []
    assert any(e["event"] == "game.restore_failed" for e in logs)
    assert game.id not in records()


def test_a_forged_step_row_is_never_unpickled(data_dir):
    game = create_game(GameConfig(), seats())
    registry.run(game.id, lambda g: g.join(0))
    [first, *_] = step_indexes(game.id)
    with Session(get_engine()) as db:
        step = db.get(GameStep, (game.id, first))
        # Signed with another key: only the app's key counts.
        step.state = b"\0" * 32 + pickle.dumps(Payload())
        db.add(step)
        db.commit()
    with pytest.raises(NotFound):
        registry.run(game.id, lambda g: g.view(), since=first - 1)
    assert RAN == []
    assert game.id not in records()


def test_no_game_starts_past_the_live_games_cap(data_dir, monkeypatch):
    monkeypatch.setattr(registry, "MAX_LIVE_GAMES", 2)
    create_game(GameConfig(), seats())
    create_game(GameConfig(), seats())
    with pytest.raises(registry.Full):
        create_game(GameConfig(), seats())


def test_a_game_whose_seats_dont_fill_in_time_is_dropped(data_dir, monkeypatch):
    game = create_game(GameConfig(), seats(humans=2))
    deadline = load(game.id).lobby_until
    assert deadline is not None
    assert registry.run(game.id, lambda g: g.view()).lobby_until == deadline  # the countdown
    registry.run(game.id, lambda g: g.join(0))  # one of the two seats: not enough
    monkeypatch.setattr(registry, "now_ms", lambda: deadline)
    with pytest.raises(NotFound, match=registry.LOBBY_EXPIRED):
        registry.run(game.id, lambda g: g.view())
    assert game.id not in records()


def test_a_full_table_has_no_lobby_deadline(data_dir, monkeypatch):
    game = create_game(GameConfig(), seats(humans=2))
    registry.run(game.id, lambda g: g.join(0))
    registry.run(game.id, lambda g: g.join(1))
    assert records()[game.id].lobby_until is None
    deadline = registry.LOBBY_TTL_S * 1000
    monkeypatch.setattr(registry, "now_ms", lambda: load(game.id).lobby_until + deadline)
    assert registry.run(game.id, lambda g: g.view()).lobby_until is None  # started: plays on


def test_the_sweep_drops_lobbies_nobody_filled(data_dir):
    waiting = create_game(GameConfig(), seats(humans=2))
    full = create_game(GameConfig(), seats())
    registry.run(full.id, lambda g: g.join(0))
    with Session(get_engine()) as db:
        record = db.get(GameRecord, waiting.id)
        record.lobby_until = datetime.now(UTC) - timedelta(seconds=1)
        db.add(record)
        db.commit()
    assert registry.sweep() == [waiting.id]
    assert set(records()) == {full.id}


def test_a_creator_has_at_most_three_games_open(data_dir, monkeypatch):
    monkeypatch.setattr(registry, "MAX_GAMES_PER_CREATOR", 3)

    def make(creator: str | None = "a") -> GameSession:
        return registry.create(lambda i: GameSession(i, GameConfig(), seats()), creator=creator)

    first, second, _ = make(), make(), make()
    with pytest.raises(registry.TooMany):
        make()
    assert len(records()) == 3  # the refused game was taken back
    # Others, and games without a creator, don't count against it.
    make("b")
    make(None)
    # A finished game, or one left behind (nobody saved it for a while), frees its place.
    with Session(get_engine()) as db:
        record = db.get(GameRecord, first.id)
        record.finished = True
        db.add(record)
        db.commit()
    make()
    age(second.id, registry.OPEN_GAME_IDLE_S + 1)
    make()
    with pytest.raises(registry.TooMany):
        make()


def age(game_id: str, seconds: float) -> None:
    with Session(get_engine()) as db:
        record = db.get(GameRecord, game_id)
        record.updated_at = datetime.now(UTC) - timedelta(seconds=seconds)
        db.add(record)
        db.commit()


def test_idle_and_finished_games_are_swept_with_their_steps(data_dir):
    idle = create_game(GameConfig(), seats())
    registry.run(idle.id, lambda g: g.join(0))
    assert step_indexes(idle.id)
    over = create_game(GameConfig(), seats())
    registry.run(over.id, lambda g: (g.match.warn(1), g.match.warn(1), g._touch()))
    live = create_game(GameConfig(), seats())

    age(idle.id, registry.IDLE_TTL_S + 1)
    age(over.id, registry.FINISHED_TTL_S + 1)
    age(live.id, registry.FINISHED_TTL_S + 1)  # not finished: not idle yet
    with capture_logs() as logs:
        create_game(GameConfig(), seats())  # creating a game sweeps
    assert any(e["event"] == "game.swept" and e["count"] == 2 for e in logs)
    assert idle.id not in records() and over.id not in records() and live.id in records()
    assert step_indexes(idle.id) == []
