"""Routes anyone can call that write are rate limited per client address, in the database."""

from app import ratelimit
from app.config import get_settings
from app.games import registry
from app.ratelimit import Limit

SEATS = [{"kind": "human"}] + [{"kind": "bot", "bot_preset": "prolijo"}] * 5


def new_game(client, headers: dict | None = None) -> int:
    return client.post(
        "/api/games", json={"mode": "strict", "seats": SEATS}, headers=headers or {}
    ).status_code


def test_creating_games_is_limited_per_window(client, monkeypatch):
    monkeypatch.setitem(ratelimit.LIMITS, "games", Limit(2, 600))
    assert [new_game(client) for _ in range(3)] == [201, 201, 429]
    res = client.post("/api/games", json={"mode": "strict", "seats": SEATS})
    assert res.headers["Retry-After"] == "600"
    # Other buckets keep their own count.
    assert client.post("/api/logs", json={"session_id": "s", "entries": []}).status_code == 204


def test_the_window_slides(client, monkeypatch):
    monkeypatch.setitem(ratelimit.LIMITS, "games", Limit(1, 0))
    assert [new_game(client) for _ in range(2)] == [201, 201]


def test_forwarded_addresses_count_only_behind_a_trusted_proxy(client, monkeypatch):
    monkeypatch.setitem(ratelimit.LIMITS, "games", Limit(1, 600))
    a, b = {"X-Forwarded-For": "1.1.1.1"}, {"X-Forwarded-For": "2.2.2.2, 10.0.0.1"}
    # Untrusted: a forged header doesn't buy a fresh bucket.
    assert [new_game(client, a), new_game(client, b)] == [201, 429]
    monkeypatch.setenv("TRUST_PROXY", "true")
    get_settings.cache_clear()
    assert [new_game(client, a), new_game(client, b), new_game(client, b)] == [201, 201, 429]


def test_logs_are_limited(client, monkeypatch):
    monkeypatch.setitem(ratelimit.LIMITS, "logs", Limit(1, 60))
    batch = {"session_id": "s", "entries": []}
    assert [client.post("/api/logs", json=batch).status_code for _ in range(2)] == [204, 429]


def test_an_address_has_at_most_three_games_open(client, monkeypatch):
    monkeypatch.setattr(registry, "MAX_GAMES_PER_CREATOR", 3)
    monkeypatch.setenv("TRUST_PROXY", "true")
    get_settings.cache_clear()
    a, b = {"X-Forwarded-For": "1.1.1.1"}, {"X-Forwarded-For": "2.2.2.2"}
    assert [new_game(client, a) for _ in range(4)] == [201, 201, 201, 429]
    assert new_game(client, b) == 201
    escoba = {
        "format": "mano_a_mano",
        "seats": [{"kind": "human"}, {"kind": "bot", "level": "facil"}],
    }
    res = client.post("/api/escoba", json=escoba, headers=a)
    assert res.status_code == 429, res.text
    assert "3 games open" in res.json()["detail"]


def test_a_full_server_answers_503(client, monkeypatch):
    monkeypatch.setattr(registry, "MAX_LIVE_GAMES", 1)
    assert [new_game(client), new_game(client)] == [201, 503]


def test_parallel_requests_cant_pass_on_the_same_count(data_dir, monkeypatch):
    # Two requests arrive together with one hit left: each writes its hit before counting,
    # so neither passes on the stale count (counting first, both would have passed).
    from sqlmodel import Session

    from app.db import get_engine

    limit = Limit(2, 600)
    monkeypatch.setitem(ratelimit.LIMITS, "games", limit)
    with Session(get_engine()) as db:
        ratelimit.check(db, "games", "1.1.1.1")  # one hit left
        key = f"games:{ratelimit.keyed_hash('1.1.1.1')}"
        a, b = ratelimit.record(db, key), ratelimit.record(db, key)  # both written...
        assert ratelimit.count(db, key, limit) == 3  # ...so both see they are over
        assert a.id != b.id


def test_a_refused_hit_is_not_counted(client, monkeypatch):
    monkeypatch.setitem(ratelimit.LIMITS, "games", Limit(1, 600))
    assert [new_game(client) for _ in range(3)] == [201, 429, 429]
    monkeypatch.setitem(ratelimit.LIMITS, "games", Limit(2, 600))
    assert new_game(client) == 201  # the refused ones left the second hit free
