"""Games that end before their rules end them: a player forfeits, a player leaves and the
wait for them runs out, or the host ends the game."""

import pytest

from app.games import platform, registry
from app.games.platform import FORFEIT_MS, ONLINE_MS
from tests.test_local import Browser

HUMAN = {"kind": "human"}
ESCOBA_BOT = {"kind": "bot", "level": "facil"}


@pytest.fixture
def clock(monkeypatch):
    """The table's clock, moved by hand (`clock[0] += ms`)."""
    now = [platform.now_ms()]
    monkeypatch.setattr(platform, "now_ms", lambda: now[0])
    monkeypatch.setattr(registry, "now_ms", lambda: now[0])
    return now


def table(client, path="/api/games", humans=2, **body):
    """A started game: its id, the host's token and the humans' tokens."""
    if path == "/api/games":
        body = {"mode": "strict", "format": "pica_pica", **body}
    made = client.post(path, json={"seats": [HUMAN] * humans, **body}).json()
    game = made["id"]
    tokens = [
        client.post(f"/api/games/{game}/join", json={"seat": i}).json()["token"]
        for i in range(humans)
    ]
    return game, made["host_token"], tokens


def poll(client, game, token=None, **headers):
    if token:
        headers["X-Seat-Token"] = token
    return client.get(f"/api/games/{game}", headers=headers)


def view(client, game, token=None, **headers):
    return poll(client, game, token, **headers).json()


def send(client, game, what, token=None, host=None):
    headers = {"X-Seat-Token": token} if token else {"X-Host-Token": host}
    return client.post(f"/api/games/{game}/{what}", headers=headers)


def wait(client, clock, game, token, ms):
    """`ms` pass with this player polling every 4 seconds."""
    end = clock[0] + ms
    while clock[0] < end:
        clock[0] = min(end, clock[0] + 4000)
        shown = view(client, game, token)
    return shown


# --- forfeit ----------------------------------------------------------------------------


def test_a_forfeit_ends_the_partido_and_the_rival_wins(client):
    game, _, (a, b) = table(client)
    shown = send(client, game, "forfeit", a).json()
    assert shown["ended"] == {"reason": "forfeit", "seat": 0, "winners": [1]}
    rival = view(client, game, b)
    assert rival["ended"] == shown["ended"]
    assert rival["to_act"] is None and rival["deal_at"] is None
    assert rival["actions"] == [] and not rival["can_deal"]


def test_a_forfeit_loses_the_partido_for_the_whole_team(client):
    game, _, tokens = table(client, humans=4, format="parejas")
    ended = send(client, game, "forfeit", tokens[2]).json()["ended"]
    assert ended["winners"] == [1, 3]


def test_no_move_or_deal_comes_after_the_end(client, clock):
    game, host, (a, b) = table(client)
    clock[0] += 10_000
    shown = view(client, game, a)  # dealt
    token = [a, b][shown["to_act"]]
    action = view(client, game, token)["actions"][0]
    send(client, game, "forfeit", a)
    act = client.post(
        f"/api/games/{game}/act", json={"action": action}, headers={"X-Seat-Token": token}
    )
    assert act.status_code == 400 and act.json()["detail"] == "the game is over"
    assert send(client, game, "forfeit", b).status_code == 400
    assert send(client, game, "end", host=host).status_code == 400
    step = view(client, game, a)["step"]
    clock[0] += 60_000
    assert view(client, game, a)["step"] == step


def test_nobody_can_forfeit_before_the_start_or_for_a_bot(client):
    made = client.post(
        "/api/games", json={"mode": "strict", "format": "pica_pica", "seats": [HUMAN, HUMAN]}
    ).json()
    token = client.post(f"/api/games/{made['id']}/join", json={"seat": 0}).json()["token"]
    assert send(client, made["id"], "forfeit", token).status_code == 400
    assert send(client, made["id"], "end", host=made["host_token"]).status_code == 400
    bots = client.post(
        "/api/games",
        json={
            "mode": "strict",
            "format": "pica_pica",
            "seats": [HUMAN, {"kind": "client_bot", "client_bot": "champion"}],
        },
    ).json()
    client.post(f"/api/games/{bots['id']}/join", json={"seat": 0})
    assert send(client, bots["id"], "forfeit", bots["bot_tokens"]["1"]).status_code == 403


@pytest.mark.parametrize(
    ("path", "body", "winners"),
    [
        ("/api/escoba", {"format": "mano_a_mano"}, [1]),
        ("/api/chinchon", {}, [1]),
        ("/api/conga", {}, [1]),
        ("/api/casita", {}, [1]),
        ("/api/domino", {}, [1]),
        ("/api/palabras", {}, [1]),
        ("/api/generala", {}, [1]),
        ("/api/canasta", {"format": "mano_a_mano"}, [1]),
        ("/api/naval", {}, [1]),
        ("/api/poker", {}, [1]),
        # Three play each for themselves: two are left, so nobody wins.
        ("/api/chancho", {"humans": 3}, []),
    ],
)
def test_the_other_games_end_the_same_way(client, clock, path, body, winners):
    game, _, tokens = table(client, path, **body)
    clock[0] += 10_000
    view(client, game, tokens[0])
    shown = send(client, game, "forfeit", tokens[0]).json()
    assert shown["ended"] == {"reason": "forfeit", "seat": 0, "winners": winners}
    assert shown["finished"] and shown["to_act"] is None and shown["deal_at"] is None
    clock[0] += 60_000
    assert view(client, game, tokens[1])["version"] == shown["version"]
    play = client.post(f"{path}/{game}/play", json=MOVES[path], headers={"X-Seat-Token": tokens[1]})
    assert play.json()["detail"] == "the game is over"


MOVES = {
    "/api/escoba": {"card": {"number": 1, "suit": "oro"}, "take": []},
    "/api/chinchon": {"kind": "robar", "source": "mazo"},
    "/api/conga": {"kind": "robar", "source": "mazo"},
    "/api/chancho": {"kind": "chancho"},
    "/api/casita": {"kind": "tirar", "card": {"number": 1, "suit": "oro"}},
    "/api/domino": {"kind": "robar"},
    "/api/palabras": {"kind": "pasar"},
    "/api/generala": {"kind": "tirar"},
    "/api/canasta": {"kind": "robar"},
    "/api/naval": {"kind": "tirar", "cells": [0]},
    "/api/poker": {"kind": "igualar"},
}


# --- a player leaves --------------------------------------------------------------------


def test_the_game_ends_30_seconds_after_a_player_leaves(client, clock):
    game, _, (a, b) = table(client)
    assert send(client, game, "leave", b).status_code == 204
    shown = view(client, game, a)
    assert shown["seats"][1]["forfeit_at"] == clock[0] + FORFEIT_MS
    assert not shown["seats"][1]["online"]
    assert wait(client, clock, game, a, FORFEIT_MS - 1000)["ended"] is None
    shown = wait(client, clock, game, a, 1000)
    assert shown["ended"] == {"reason": "away", "seat": 1, "winners": [0]}
    # Who left finds the result when they come back.
    assert view(client, game, b)["ended"] == shown["ended"]


def test_a_player_who_just_disappears_gets_the_30_seconds_once_away(client, clock):
    game, _, (a, _b) = table(client)
    shown = wait(client, clock, game, a, ONLINE_MS)
    assert shown["seats"][1]["forfeit_at"] == clock[0] + FORFEIT_MS
    assert wait(client, clock, game, a, FORFEIT_MS)["ended"]["seat"] == 1


def test_coming_back_in_time_stops_the_wait(client, clock):
    game, _, (a, b) = table(client)
    send(client, game, "leave", b)
    wait(client, clock, game, a, FORFEIT_MS - 1000)
    back = view(client, game, b)
    assert back["seats"][1]["forfeit_at"] is None and back["seats"][1]["online"]
    shown = wait(client, clock, game, a, 10_000)
    assert shown["ended"] is None and shown["seats"][1]["forfeit_at"] is None


def test_a_table_everyone_left_stays_as_it_was(client, clock):
    game, _, (a, b) = table(client)
    send(client, game, "leave", b)
    send(client, game, "leave", a)
    clock[0] += 3_600_000
    shown = view(client, game, a)
    assert shown["ended"] is None
    # Now someone waits again, so the other gets their 30 seconds from here.
    shown = wait(client, clock, game, a, 4000)
    assert shown["seats"][1]["forfeit_at"] == clock[0] + FORFEIT_MS


def test_nobody_waits_for_the_only_player_against_bots(client, clock):
    bots = [HUMAN, {"kind": "bot", "bot_preset": "prolijo"}]
    game = client.post(
        "/api/games", json={"mode": "strict", "format": "pica_pica", "seats": bots}
    ).json()["id"]
    token = client.post(f"/api/games/{game}/join", json={"seat": 0}).json()["token"]
    send(client, game, "leave", token)
    clock[0] += 3_600_000
    assert view(client, game, None)["ended"] is None
    assert view(client, game, token)["ended"] is None


def test_a_conditional_poll_sees_the_wait_end(client, clock):
    game, _, (a, b) = table(client)
    clock[0] += 10_000
    view(client, game, b)
    send(client, game, "leave", b)
    wait(client, clock, game, a, FORFEIT_MS - 1000)
    first = poll(client, game, a)
    tag = {"If-None-Match": first.headers["ETag"]}
    assert poll(client, game, a, **tag).status_code == 304
    clock[0] += 1000
    assert poll(client, game, a, **tag).json()["ended"]["reason"] == "away"


def test_a_freed_seat_waits_for_someone_else_without_a_countdown(client, clock):
    game, host, (a, b) = table(client)
    send(client, game, "leave", b)
    client.post(f"/api/games/{game}/seats/1/reset", headers={"X-Host-Token": host})
    shown = wait(client, clock, game, a, 2 * FORFEIT_MS)
    assert shown["ended"] is None and shown["seats"][1]["forfeit_at"] is None
    assert client.post(f"/api/games/{game}/join", json={"seat": 1}).status_code == 200


def test_seats_sharing_a_device_are_all_here(client, clock):
    game, _, tokens = table(client, humans=4, format="parejas")
    others = {"X-Other-Seats": ",".join([*tokens[1:], "not-a-token"])}
    for _ in range(20):
        clock[0] += 4000
        shown = view(client, game, tokens[0], **others)
    assert shown["ended"] is None and all(s["online"] for s in shown["seats"])


def test_an_eliminated_player_may_leave(client, clock):
    game, _, tokens = table(client, "/api/chinchon", humans=3)
    registry.run(game, lambda g: (g.partida.out.add(2), g._touch()))
    send(client, game, "leave", tokens[2])
    for _ in range(20):
        clock[0] += 4000
        view(client, game, tokens[1])
        shown = view(client, game, tokens[0])
    assert shown["ended"] is None
    assert send(client, game, "forfeit", tokens[2]).status_code == 400
    # With seat 2 out, seat 1 is the only one left against seat 0.
    assert send(client, game, "forfeit", tokens[0]).json()["ended"]["winners"] == [1]


# --- the host -----------------------------------------------------------------------------


def test_only_the_host_ends_the_game_and_nobody_wins(client):
    game, host, (a, _b) = table(client)
    assert send(client, game, "end", host="nope").status_code == 403
    assert send(client, game, "end", host=host).status_code == 200
    assert view(client, game, a)["ended"] == {"reason": "host", "seat": None, "winners": []}


def test_an_ended_game_no_longer_counts_as_open(client, monkeypatch):
    monkeypatch.setattr(registry, "MAX_LIVE_GAMES", 1)
    game, host, _ = table(client)
    body = {"mode": "strict", "format": "pica_pica", "seats": [HUMAN, HUMAN]}
    assert client.post("/api/games", json=body).status_code == 503
    send(client, game, "end", host=host)
    assert client.post("/api/games", json=body).status_code == 201


# --- offline ------------------------------------------------------------------------------


def test_offline_games_can_be_forfeited_and_ended():
    browser = Browser()
    body = {"seats": [HUMAN, ESCOBA_BOT], "format": "mano_a_mano"}
    for what in ("forfeit", "end"):
        made = browser.post("/api/escoba", json_body=body).json()
        path = f"/api/games/{made['id']}"
        token = browser.post(f"{path}/join", json_body={"seat": 0}).json()["token"]
        seat, host = {"X-Seat-Token": token}, {"X-Host-Token": made["host_token"]}
        res = browser.post(f"{path}/{what}", seat if what == "forfeit" else host)
        assert res.status_code == 200 and res.changed == made["id"]
        assert res.json()["ended"]["reason"] == ("forfeit" if what == "forfeit" else "host")
        assert browser.post(f"{path}/{what}").status_code == 422  # no token
