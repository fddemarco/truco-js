"""Rooms (app/games/room.py, ADR 0011): people gather at the game's link, the host sets it up
and starts, and the same people can play another."""

import random

import pytest

from app.games import platform, registry
from app.games.room import LEAVE_GRACE_MS, MAX_MEMBERS, Room
from app.games.schemas import GameOptions
from app.games.session import GameSession
from tests.test_registry import load

PRESET = {"kind": "bot", "bot_preset": "prolijo"}
CLIENT = {"kind": "client_bot", "client_bot": "team:sheriff@live", "marker": "escudo"}


@pytest.fixture
def clock(monkeypatch):
    now = [platform.now_ms()]
    monkeypatch.setattr(platform, "now_ms", lambda: now[0])
    monkeypatch.setattr(registry, "now_ms", lambda: now[0])
    return now


class Table:
    """A room over the API, as its people's browsers use it."""

    def __init__(self, client, fmt="parejas_pica_pica", **options):
        self.client = client
        body = {
            "options": {"game": "truco", "format": fmt, **options},
            "name": "Ana",
            "character": "sombra",
        }
        res = client.post("/api/rooms", json=body)
        assert res.status_code == 201, res.text
        self.id, self.host = res.json()["id"], res.json()["token"]

    def join(self, name="", character=None):
        body = {"name": name, "character": character}
        res = self.client.post(f"/api/rooms/{self.id}/join", json=body)
        assert res.status_code == 200, res.text
        return res.json()["token"]

    def view(self, token=None):
        headers = {"X-Seat-Token": token or self.host}
        res = self.client.get(f"/api/games/{self.id}", headers=headers)
        assert res.status_code == 200, res.text
        return res.json()

    def ask(self, method, path, body=None, token=None, status=200):
        headers = {"X-Seat-Token": token or self.host}
        res = self.client.request(
            method, f"/api/rooms/{self.id}/{path}", json=body, headers=headers
        )
        assert res.status_code == status, res.text
        return res.json()

    def options(self, fmt, **options):
        return self.ask("PUT", "options", {"game": "truco", "format": fmt, **options})

    def bots(self, *places, bot=PRESET):
        return self.ask("PUT", "bots", {"bots": [{**bot, "place": p} for p in places]})

    def start(self, *places, bot=PRESET, **kw):
        body = {"bots": [{**bot, "place": p} for p in places]}
        return self.ask("POST", "start", body, **kw)


def places(view) -> dict:
    """Who is in each place (bots as "bot"), and who waits under None."""
    out: dict = {}
    for s in view["seats"]:
        name = s["name"] if s["kind"] == "human" else "bot"
        if s["place"] is None:
            out.setdefault(None, []).append(name)
        else:
            out[s["place"]] = name
    return out


def member(view, name) -> str:
    return next(s["id"] for s in view["seats"] if s["name"] == name)


def test_a_room_is_created_with_its_host_in_the_first_place(client):
    table = Table(client)
    view = table.view()
    assert view["room"] is True and view["started"] is False and view["places"] == 4
    assert view["options"]["format"] == "parejas_pica_pica"
    assert view["lobby_until"] is not None
    [ana] = view["seats"]
    assert (ana["name"], ana["character"], ana["host"], ana["place"]) == ("Ana", "sombra", True, 0)
    assert view["me"] == 0
    # Tokens stay private.
    assert table.host not in client.get(f"/api/games/{table.id}").text


def test_people_join_in_turns_between_the_teams_and_the_rest_wait(client):
    table = Table(client, "pica_pica")
    beto = table.join("Beto", "sombra")
    table.join("Caro")
    view = table.view(beto)
    assert places(view) == {0: "Ana", 1: "Beto", None: ["Caro"]}
    assert view["seats"][view["me"]]["name"] == "Beto"
    assert len({s["character"] for s in view["seats"]}) == 3  # sombra was taken
    # A bigger table seats who was waiting; a smaller one puts out the last places.
    assert places(table.options("parejas")) == {0: "Ana", 1: "Beto", 2: "Caro"}
    assert places(table.options("pica_pica")) == {0: "Ana", 1: "Beto", None: ["Caro"]}


def test_a_room_has_a_limit_of_people(client):
    table = Table(client)
    for _ in range(MAX_MEMBERS - 1):
        table.join()
    res = client.post(f"/api/rooms/{table.id}/join", json={})
    assert res.status_code == 409


def test_the_host_moves_people_and_whoever_was_there_takes_their_place(client):
    table = Table(client)
    table.join("Beto")
    view = table.join("Caro") and table.view()
    view = table.ask("POST", "move", {"member": member(view, "Beto"), "place": 2})
    assert places(view) == {0: "Ana", 1: "Caro", 2: "Beto"}
    view = table.ask("POST", "move", {"member": member(view, "Beto"), "place": 3})
    assert places(view) == {0: "Ana", 1: "Caro", 3: "Beto"}
    table.ask("POST", "move", {"member": member(view, "Beto"), "place": 5}, status=400)
    table.ask("POST", "move", {"member": "nobody", "place": 1}, status=404)


def test_someone_waiting_swaps_with_someone_playing(client):
    table = Table(client, "pica_pica")
    table.join("Beto")
    table.join("Caro")
    view = table.ask("POST", "move", {"member": member(table.view(), "Caro"), "place": 0})
    assert places(view) == {0: "Caro", 1: "Beto", None: ["Ana"]}
    # The host waits outside and still decides.
    table.options("parejas")


def test_only_the_host_decides(client):
    table = Table(client)
    beto = table.join("Beto")
    ana = member(table.view(), "Ana")
    asks = [
        ("PUT", "options", {"game": "truco", "format": "pica_pica"}),
        ("POST", "move", {"member": ana, "place": 1}),
        ("POST", "shuffle", None),
        ("PUT", "bots", {"bots": []}),
        ("DELETE", f"members/{ana}", None),
        ("POST", "start", {"bots": []}),
    ]
    for method, path, body in asks:
        table.ask(method, path, body, token=beto, status=403)
        table.ask(method, path, body, token="nobody", status=403)
    table.ask("DELETE", f"members/{ana}", status=400)  # nor can they throw themselves out


def test_bots_fill_places_and_give_them_up_to_people(client):
    table = Table(client)
    view = table.bots(1, 2, 3)
    assert places(view) == {0: "Ana", 1: "bot", 2: "bot", 3: "bot"}
    assert {s["bot"] for s in view["seats"] if s["kind"] == "bot"} == {"preset:prolijo"}
    bot_face = next(s["character"] for s in view["seats"] if s["place"] == 1)
    table.join("Beto", bot_face)  # a person keeps their character: the bot takes another
    view = table.view()
    assert places(view) == {0: "Ana", 1: "Beto", 2: "bot", 3: "bot"}
    assert len({s["character"] for s in view["seats"]}) == 4
    # Another bot over the one that was there; never over a person.
    view = table.bots(1, 2, bot=CLIENT)
    assert places(view) == {0: "Ana", 1: "Beto", 2: "bot", 3: "bot"}
    bots = {s["place"]: (s["bot"], s["marker"]) for s in view["seats"] if s["kind"] == "bot"}
    assert bots == {2: ("team:sheriff@live", "escudo"), 3: ("preset:prolijo", None)}
    # A smaller table drops them, and the host takes one away.
    out = next(s["id"] for s in view["seats"] if s["place"] == 3)
    assert places(table.ask("DELETE", f"members/{out}")) == {0: "Ana", 1: "Beto", 2: "bot"}
    assert places(table.options("pica_pica")) == {0: "Ana", 1: "Beto"}


@pytest.mark.parametrize("bot", [{"kind": "bot", "bot_preset": "x"}, {"kind": "client_bot"}])
def test_an_unknown_bot_is_refused(client, bot):
    table = Table(client)
    table.ask("PUT", "bots", {"bots": [{**bot, "place": 1}]}, status=400)


def test_what_cant_be_played_is_refused(client):
    bad = {
        "game": "truco",
        "format": "pica_pica",
        "scoring": {"chains": [{"chain": ["truco", "envido"], "quiero": 3}]},
    }
    assert client.post("/api/rooms", json={"options": bad}).status_code == 422
    table = Table(client)
    table.ask("PUT", "options", bad, status=400)
    assert table.view()["options"]["format"] == "parejas_pica_pica"


def test_the_dice_balance_the_teams():
    for seed in range(30):
        room = Room("r", GameOptions(format="redonda"), "Ana", None)
        token = room.seats[0].token
        for name in ("Beto", "Caro"):
            room.enter(name, None)
        room.shuffle(token, random.Random(seed))
        teams = [m.place % 2 for m in room.people]
        assert sorted((teams.count(0), teams.count(1))) == [1, 2]
    seen = set()
    for seed in range(40):
        room.shuffle(token, random.Random(seed))
        seen.add(tuple(m.place for m in room.people))
    assert len(seen) > 8


def test_a_removed_player_is_out(client):
    table = Table(client)
    beto = table.join("Beto")
    view = table.ask("DELETE", f"members/{member(table.view(), 'Beto')}")
    assert places(view) == {0: "Ana"}
    res = client.get(f"/api/games/{table.id}", headers={"X-Seat-Token": beto})
    assert res.status_code == 403


def test_closing_the_page_frees_the_place_unless_they_come_back(client, clock):
    table = Table(client)
    beto, caro = table.join("Beto"), table.join("Caro")
    for token in (beto, caro):
        client.post(f"/api/games/{table.id}/leave", headers={"X-Seat-Token": token})
    assert [s["online"] for s in table.view()["seats"]] == [True, False, False]
    clock[0] += LEAVE_GRACE_MS // 2
    table.view(beto)  # a reload
    clock[0] += LEAVE_GRACE_MS
    assert places(table.view()) == {0: "Ana", 1: "Beto"}


def test_someone_in_another_app_stays_as_away(client, clock):
    table = Table(client)
    table.join("Beto")
    clock[0] += 60_000
    seats = table.view()["seats"]
    assert [(s["name"], s["online"]) for s in seats] == [("Ana", True), ("Beto", False)]


def test_when_the_host_leaves_the_next_person_is_the_host(client, clock):
    table = Table(client)
    beto = table.join("Beto")
    client.post(f"/api/games/{table.id}/leave", headers={"X-Seat-Token": table.host})
    clock[0] += LEAVE_GRACE_MS
    view = table.view(beto)
    assert [(s["name"], s["host"], s["place"]) for s in view["seats"]] == [("Beto", True, 1)]
    table.ask("PUT", "options", {"game": "truco", "format": "pica_pica"}, token=beto)


def test_an_unanswered_poll_wakes_when_someone_who_left_is_out(client, clock):
    table = Table(client)
    beto = table.join("Beto")
    client.post(f"/api/games/{table.id}/leave", headers={"X-Seat-Token": beto})
    res = client.get(f"/api/games/{table.id}", headers={"X-Seat-Token": table.host})
    headers = {"X-Seat-Token": table.host, "If-None-Match": res.headers["ETag"]}
    assert client.get(f"/api/games/{table.id}", headers=headers).status_code == 304
    clock[0] += LEAVE_GRACE_MS
    assert client.get(f"/api/games/{table.id}", headers=headers).status_code == 200


def test_a_room_closes_five_minutes_after_it_was_created(client, clock):
    table = Table(client)
    clock[0] += registry.LOBBY_TTL_S * 1000 - 1000
    table.join("Beto")  # doesn't buy time
    clock[0] += 1000
    res = client.get(f"/api/games/{table.id}", headers={"X-Seat-Token": table.host})
    assert (res.status_code, res.json()["detail"]) == (404, "lobby_expired")


# --- the game ---------------------------------------------------------------------------


def test_the_room_becomes_its_game_for_the_same_link_and_tokens(client, clock):
    table = Table(client, team_names=["Los Pumas", "Los Teros"], mode="interactive")
    beto = table.join("Beto")
    room = table.view()
    table.ask("GET", "started", status=409)
    table.ask("POST", "start", {"bots": []}, status=400)  # two places are free
    table.ask("POST", "move", {"member": member(room, "Beto"), "place": 2})
    started = table.start(1, 3, bot=CLIENT)
    assert [(i, b["name"]) for i, b in started["bots"].items()] == [
        ("1", "team:sheriff@live"),
        ("3", "team:sheriff@live"),
    ]
    view = table.view(beto)
    assert "room" not in view and view["started"] and view["version"] > room["version"]
    assert view["me"] == 2 and view["mode"] == "interactive"
    assert view["format"] == "parejas_pica_pica"
    assert view["team_names"] == ["Los Pumas", "Los Teros"]
    assert [s["name"] for s in view["seats"]][::2] == ["Ana", "Beto"]
    assert view["seats"][0]["character"] == "sombra"
    assert view["seats"][1]["marker"] == "escudo"
    clock[0] = view["deal_at"]
    assert len(table.view(beto)["my_cards"]) == 3
    # The answer can be asked for again (a lost one), by the host alone.
    assert table.ask("GET", "started") == started
    table.ask("GET", "started", token=beto, status=403)
    table.ask("POST", "start", {"bots": []}, status=409)
    # The host's token works on the game, and the room's requests don't any more.
    table.ask("POST", "shuffle", status=409)
    assert client.post(f"/api/rooms/{table.id}/join", json={}).status_code == 409
    end = client.post(f"/api/games/{table.id}/end", headers={"X-Host-Token": started["host_token"]})
    assert end.status_code == 200


def test_every_format_starts_from_a_room(client):
    for fmt, size in [("pica_pica", 2), ("parejas", 4), ("reglamento", 6), ("redonda", 6)]:
        table = Table(client, fmt)
        started = table.start(*range(1, size))
        view = table.view()
        assert view["format"] == fmt and len(view["seats"]) == size
        client.post(f"/api/games/{table.id}/end", headers={"X-Host-Token": started["host_token"]})


def test_who_waited_can_watch_the_game(client):
    table = Table(client, "pica_pica")
    table.join("Beto")
    caro = table.join("Caro")
    table.start()
    res = client.get(f"/api/games/{table.id}", headers={"X-Seat-Token": caro})
    assert res.status_code == 403
    assert client.get(f"/api/games/{table.id}").json()["me"] is None


def test_a_started_game_has_no_deadline(client, clock):
    table = Table(client, "pica_pica")
    table.start(1)
    clock[0] += registry.LOBBY_TTL_S * 1000 + 1
    assert table.view()["lobby_until"] is None
    assert registry.sweep() == []


def test_everyone_goes_back_to_the_room_for_another_game(client, clock):
    table = Table(client, "pica_pica")
    beto, caro = table.join("Beto"), table.join("Caro")
    table.ask("POST", "again", token="nobody", status=403)
    host_token = table.start()["host_token"]
    table.ask("POST", "again", token=beto, status=400)  # not over
    before = table.view()
    clock[0] = before["deal_at"]
    steps = table.view()["step"]
    clock[0] += registry.LOBBY_TTL_S * 1000
    client.post(f"/api/games/{table.id}/end", headers={"X-Host-Token": host_token})
    table.view()
    room = table.ask("POST", "again", token=beto)
    assert room["room"] and places(room) == {0: "Ana", 1: "Beto", None: ["Caro"]}
    assert room["version"] > before["version"]
    # Five more minutes, for the sweep too.
    view = table.view(caro)
    assert view["lobby_until"] == clock[0] + registry.LOBBY_TTL_S * 1000
    assert registry.sweep() == []
    assert table.ask("POST", "again")["room"]  # someone else had asked already
    # And the next game goes on from there.
    table.start()
    clock[0] = table.view()["deal_at"]
    view = table.view()
    assert view["step"] > steps and len(view["my_cards"]) == 3


def test_whoever_comes_back_first_is_the_host_if_the_host_is_gone(client, clock):
    table = Table(client, "pica_pica")
    beto = table.join("Beto")
    table.start()
    clock[0] += 60_000
    table.view(beto)
    client.post(f"/api/games/{table.id}/forfeit", headers={"X-Seat-Token": beto})
    room = table.ask("POST", "again", token=beto)
    assert [s["name"] for s in room["seats"] if s["host"]] == ["Beto"]


def test_a_game_made_without_a_room_has_none_to_go_back_to(client):
    seats = [{"kind": "human"}, {"kind": "bot"}]
    game = client.post("/api/games", json={"format": "pica_pica", "seats": seats}).json()["id"]
    token = client.post(f"/api/games/{game}/join", json={"seat": 0}).json()["token"]
    res = client.post(f"/api/rooms/{game}/again", headers={"X-Seat-Token": token})
    assert res.status_code == 404


def test_a_seat_of_a_room_isnt_taken_or_freed_as_a_games(client):
    table = Table(client)
    assert client.post(f"/api/games/{table.id}/join", json={"seat": 1}).status_code == 409
    headers = {"X-Host-Token": "x"}
    assert client.post(f"/api/games/{table.id}/seats/0/reset", headers=headers).status_code == 409


def test_what_is_stored(client):
    table = Table(client, "pica_pica")
    assert isinstance(load(table.id), Room)
    table.start(1)
    game = load(table.id)
    assert isinstance(game, GameSession) and isinstance(game.room, Room)
    assert game.successor is None and game.room.successor is None
