"""Conditional polls (GET /api/games/{id} with If-None-Match): while nothing at the table
changed and nothing is due, the answer is an empty 304 read from two columns, not the game."""

from sqlmodel import Session

from app.db import get_engine
from app.games import registry
from app.models import GameRecord

HUMAN = {"kind": "human"}
BOT = {"kind": "bot", "bot_preset": "prolijo"}


def table(client, humans: int = 2) -> tuple[str, list[str]]:
    seats = [HUMAN] * humans + [BOT] * (6 - humans)
    game = client.post("/api/games", json={"mode": "strict", "seats": seats}).json()["id"]
    tokens = [
        client.post(f"/api/games/{game}/join", json={"seat": i}).json()["token"]
        for i in range(humans)
    ]
    return game, tokens


def poll(client, game: str, token: str | None, etag: str | None = None, **params):
    headers = {"X-Seat-Token": token} if token else {}
    if etag:
        headers["If-None-Match"] = etag
    return client.get(f"/api/games/{game}", headers=headers, params=params)


def no_deal_due(game: str) -> None:
    """Push the table's next moment away, so only a change makes the tag stale."""
    with Session(get_engine()) as db:
        record = db.get(GameRecord, game)
        record.wake_at = None
        db.add(record)
        db.commit()


def test_an_unchanged_table_answers_304_without_loading_the_game(client, monkeypatch):
    game, tokens = table(client)
    no_deal_due(game)
    first = poll(client, game, tokens[0])
    etag = first.headers["ETag"]
    loads = []
    monkeypatch.setattr(registry, "_load", lambda *a: loads.append(a))
    again = poll(client, game, tokens[0], etag)
    assert again.status_code == 304
    assert again.headers["ETag"] == etag and again.content == b""
    assert loads == []


def test_a_change_anyone_sees_makes_the_tag_stale(client):
    game, tokens = table(client)
    no_deal_due(game)
    etag = poll(client, game, tokens[0]).headers["ETag"]
    # Another player turning to look at someone is shown to the table.
    poll(client, game, tokens[1], look=4)
    no_deal_due(game)
    fresh = poll(client, game, tokens[0], etag)
    assert fresh.status_code == 200
    assert fresh.headers["ETag"] != etag


def test_presence_alone_keeps_the_tag(client, monkeypatch):
    now = [10**13]
    monkeypatch.setattr("app.games.platform.now_ms", lambda: now[0])
    monkeypatch.setattr(registry, "now_ms", lambda: now[0])
    # Every seat human: nothing plays by itself, so after the deal only presence moves.
    game, tokens = table(client, humans=6)
    now[0] += 10_000  # nobody is away yet: that would start the wait for them (`forfeit_at`)
    for token in tokens:
        poll(client, game, token)  # the first of them deals
    etag = poll(client, game, tokens[0]).headers["ETag"]
    now[0] += registry.PRESENCE_SAVE_MS  # seat 1's next poll stamps its presence: a write
    poll(client, game, tokens[1])
    assert poll(client, game, tokens[0], etag).status_code == 304


def test_the_tag_is_the_seats_own(client):
    game, tokens = table(client)
    no_deal_due(game)
    etag = poll(client, game, tokens[0]).headers["ETag"]
    assert poll(client, game, tokens[1], etag).status_code == 200  # another seat's view
    assert poll(client, game, None, etag).status_code == 200  # a spectator's
    assert poll(client, game, tokens[0], etag, look=1).status_code == 200  # another camera
    assert poll(client, game, tokens[0], etag, since=0).status_code == 200  # other steps


def test_a_due_deal_loads_the_game(client, monkeypatch):
    game, tokens = table(client)
    first = poll(client, game, tokens[0])
    with Session(get_engine()) as db:
        wake_at = db.get(GameRecord, game).wake_at
    assert wake_at is not None  # the first deal
    monkeypatch.setattr(registry, "now_ms", lambda: wake_at)
    monkeypatch.setattr("app.games.platform.now_ms", lambda: wake_at)
    dealt = poll(client, game, tokens[0], first.headers["ETag"])
    assert dealt.status_code == 200
    assert dealt.json()["my_cards"]


def test_a_row_from_before_conditional_polls_always_loads(client):
    game, tokens = table(client)
    no_deal_due(game)
    etag = poll(client, game, tokens[0]).headers["ETag"]
    with Session(get_engine()) as db:
        record = db.get(GameRecord, game)
        record.view_rev = 0
        db.add(record)
        db.commit()
    assert poll(client, game, tokens[0], etag).status_code == 200


def test_an_unknown_game_is_404_with_or_without_a_tag(client):
    assert poll(client, "nope", None, 'W/"1-x"').status_code == 404


def test_the_browser_may_not_keep_the_view(client):
    # A stored view would make the browser turn plain polls into conditional ones, whose 304
    # doesn't mark the seat as seen: an idle player would show as away.
    game, tokens = table(client)
    no_deal_due(game)
    first = poll(client, game, tokens[0])
    again = poll(client, game, tokens[0], first.headers["ETag"])
    assert (first.status_code, again.status_code) == (200, 304)
    assert first.headers["Cache-Control"] == again.headers["Cache-Control"] == "no-store"
