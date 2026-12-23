"""Rooms of the other card games (app/games/room_games.py): the same room, each game's own
options, places and bots."""

import random

import pytest

from app.games import registry
from app.games.room import Room
from app.games.room_schemas import ChanchoRoomOptions, ChinchonRoomOptions
from tests.test_rooms import Table, clock, member, places  # noqa: F401  (clock: a fixture)

NORMAL = {"kind": "bot", "level": "dificil", "marker": "escudo"}
TRES = {"game": "escoba", "format": "tres"}
PAREJAS = {"game": "escoba", "format": "parejas"}


class Any(Table):
    """A room of any game: its options are given whole."""

    def __init__(self, client, **options):
        self.client = client
        body = {"options": options, "name": "Ana", "character": "sombra"}
        res = client.post("/api/rooms", json=body)
        assert res.status_code == 201, res.text
        self.id, self.host = res.json()["id"], res.json()["token"]


@pytest.mark.parametrize(
    ("options", "size", "teams"),
    [
        ({"game": "escoba", "format": "mano_a_mano", "target": 15}, 2, False),
        ({"game": "escoba", "format": "tres"}, 3, False),
        ({"game": "escoba", "format": "parejas"}, 4, True),
        ({"game": "escoba", "format": "cuatro"}, 4, False),
        (
            {"game": "chinchon", "players": 3, "deck": 40, "limit": 101, "reenganche": True},
            3,
            False,
        ),
        ({"game": "conga", "players": 4, "deck": 48, "limit": 70, "reenganche": False}, 4, False),
        ({"game": "chancho", "players": 5, "eliminacion": True}, 5, False),
        ({"game": "casita", "players": 3, "target": 2}, 3, False),
        ({"game": "domino", "format": "tres", "target": 50}, 3, False),
        ({"game": "domino", "format": "parejas"}, 4, True),
        ({"game": "palabras", "players": 3, "lengua": "en", "assisted": True}, 3, False),
        ({"game": "generala", "players": 6, "doble": False}, 6, False),
        ({"game": "canasta", "format": "parejas", "target": 3000}, 4, True),
        ({"game": "canasta", "format": "tres"}, 3, False),
        ({"game": "naval", "tiros": "salva", "fleet": "cuaderno", "touching": True}, 2, False),
        ({"game": "poker", "players": 5, "stack": 4000, "pace": 12}, 5, False),
    ],
)
def test_a_room_becomes_its_game(client, clock, options, size, teams):  # noqa: F811
    table = Any(client, **options)
    beto = table.join("Beto")
    room = table.view()
    assert (room["game"], room["places"], room["teams"]) == (options["game"], size, teams)
    assert room["options"].items() >= options.items()
    table.start(*range(2, size), bot=NORMAL)
    view = table.view(beto)
    assert view["game"] == options["game"] and view["started"] and view["me"] == 1
    assert [s["name"] for s in view["seats"]][:2] == ["Ana", "Beto"]
    assert all(s["marker"] == "escudo" for s in view["seats"][2:])
    for key, value in options.items():
        if key not in ("players", "game"):
            assert view[key] == value
    clock[0] = view["deal_at"] or clock[0]  # they deal their first hand at once
    view = table.view(beto)
    own = {"domino": "my_tiles", "palabras": "my_rack", "generala": "boxes", "naval": "placing"}
    assert view[own.get(options["game"], "my_cards")]


def test_the_same_people_play_another(client, clock):  # noqa: F811
    table = Any(client, game="chancho", players=3)
    beto = table.join("Beto")
    host_token = table.start(2, bot=NORMAL)["host_token"]
    client.post(f"/api/games/{table.id}/end", headers={"X-Host-Token": host_token})
    room = table.ask("POST", "again", token=beto)
    assert room["game"] == "chancho" and places(room) == {0: "Ana", 1: "Beto", 2: "bot"}
    assert room["seats"][2]["bot"] == "level:dificil"
    table.start()
    assert table.view()["started"]


def test_the_host_changes_how_many_play(client):
    table = Any(client, game="chinchon", players=2)
    table.join("Beto")
    table.join("Caro")
    assert places(table.view()) == {0: "Ana", 1: "Beto", None: ["Caro"]}
    room = table.ask("PUT", "options", {"game": "chinchon", "players": 4})
    assert places(room) == {0: "Ana", 1: "Beto", 2: "Caro"}


def test_a_room_keeps_its_game(client):
    table = Any(client, **PAREJAS)
    table.ask("PUT", "options", {"game": "chinchon"}, status=400)
    table.ask("PUT", "options", {"game": "damas"}, status=422)
    assert client.post("/api/rooms", json={"options": {"format": "tres"}}).status_code == 422
    unknown = {**PAREJAS, "party": {"modifiers": ["nope"]}}
    table.ask("PUT", "options", unknown, status=400)
    assert table.view()["options"]["party"] is None


def test_browser_bots_sit_where_the_game_has_them(client):
    bot = {"kind": "client_bot", "client_bot": "pimc"}
    table = Any(client, **TRES)
    assert table.bots(1, bot=bot)["seats"][1]["bot"] == "pimc"
    started = table.start(2, bot=NORMAL)
    assert [(i, b["name"]) for i, b in started["bots"].items()] == [("1", "pimc")]
    chancho = Any(client, game="chancho", players=3)
    chancho.ask("PUT", "bots", {"bots": [{**bot, "place": 1}]}, status=400)
    chancho.ask("PUT", "bots", {"bots": [{"kind": "client_bot", "place": 1}]}, status=400)
    for game in ("casita", "canasta", "domino", "generala", "naval", "poker"):
        other = Any(client, game=game)
        other.ask("PUT", "bots", {"bots": [{**bot, "place": 1}]}, status=400)


def test_in_modo_fiesta_a_browser_bot_plays_as_the_strongest_level(client):
    table = Any(client, **TRES, party={"intensity": "suave"})
    started = table.start(1, 2, bot={"kind": "client_bot", "client_bot": "pimc"})
    assert started["bots"] == {}
    assert table.view()["party"] is not None


@pytest.mark.parametrize("options", [ChinchonRoomOptions(players=3), ChanchoRoomOptions(players=5)])
def test_the_dice_draw_every_place_when_nobody_has_a_partner(options):
    room = Room("r", options, "Ana", None)
    token = room.seats[0].token
    room.enter("Beto", None)
    seen = set()
    for seed in range(60):
        room.shuffle(token, random.Random(seed))
        seen.add(tuple(m.place for m in room.people))
    n = options.players
    assert len(seen) == n * (n - 1)  # both of them, anywhere


def test_a_room_is_stored_as_its_game(client):
    from sqlmodel import Session

    from app.db import get_engine
    from app.models import GameRecord

    table = Any(client, game="chinchon")
    with Session(get_engine()) as db:
        record = db.get(GameRecord, table.id)
        assert record is not None and record.game == "chinchon"
    assert registry.sweep() == []
