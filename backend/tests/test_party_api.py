"""Modo Fiesta through the API (docs/party-mode.md): setup, the catalogue, the party in the view,
using a power and its events. Strict mode only (party-mode §7)."""

from app.games import registry
from app.truco.cards import Card
from app.truco.party.base import REGISTRY
from tests.test_games_api import HUMAN, h, join, next_mano, view

BOT = {"kind": "bot", "bot_preset": "prolijo"}


def create(client, party: dict | None = None, mode="strict", seats=None) -> str:
    body = {
        "mode": mode,
        "format": "pica_pica",
        "seats": seats or [HUMAN, BOT],
        "party": party if party is not None else {"seed": 3},
    }
    res = client.post("/api/games", json=body)
    assert res.status_code == 201, res.text
    return res.json()["id"]


def give(game: str, mod_id: str, team: int = 0) -> None:
    def add(g):
        g.match.party.charges[team].append(REGISTRY[mod_id](team=team))
        g.version += 1  # saved

    registry.run(game, add)


def test_the_catalogue_lists_every_modifier(client):
    res = client.get("/api/games/party/modifiers")
    assert res.status_code == 200
    mods = {m["id"]: m for m in res.json()}
    assert set(mods) == set(REGISTRY)
    assert mods["robo"] == {
        "id": "robo",
        "scope": "jugador",
        "kind": "carga",
        "grant": "sorteo",
        "power": 4,
        "rarity": "legendaria",
        "partners_only": False,
        "passive": False,
        "manos": None,
    }


def test_a_party_game_shows_its_hidden_deck(client):
    game = create(client)
    token = join(client, game, 0)
    v = next_mano(client, game, token)
    party = v["party"]
    assert party["slots"] == 5 and party["revealed"] == [] and party["next_at"] == 10
    assert party["charges"] == [[], []]
    assert "deck" not in party  # the deck stays face down (§1.2)


def test_a_normal_game_has_no_party(client):
    res = client.post("/api/games", json={"format": "pica_pica", "seats": [HUMAN, BOT]})
    game = res.json()["id"]
    token = join(client, game, 0)
    assert next_mano(client, game, token)["party"] is None


def test_party_setup_is_refused_in_interactive_mode_with_unknown_ids_or_client_bots(client):
    body = {"format": "pica_pica", "seats": [HUMAN, BOT]}
    res = client.post("/api/games", json={**body, "mode": "interactive", "party": {}})
    assert res.status_code == 422 and "strict" in res.text
    res = client.post("/api/games", json={**body, "party": {"modifiers": ["nope"]}})
    assert res.status_code == 422 and "nope" in res.text
    seats = [HUMAN, {"kind": "client_bot", "client_bot": "champion"}]
    res = client.post("/api/games", json={**body, "seats": seats, "party": {}})
    assert res.status_code == 422


def test_using_a_power_through_the_api(client):
    game = create(client)
    token = join(client, game, 0)
    v = next_mano(client, game, token)
    give(game, "espia", 0)
    give(game, "espia", 1)
    v = view(client, game, token)
    while v["to_act"] != 0:  # the bot is mano: it moves first
        v = next_mano(client, game, token)
        give(game, "espia", 0)
    uses = [a for a in v["actions"] if a["kind"] == "usar_poder"]
    assert uses and uses[0]["power"] == "espia" and uses[0]["target"] == 1
    res = client.post(f"/api/games/{game}/act", headers=h(token), json={"action": uses[0]})
    assert res.status_code == 200, res.text
    v = res.json()
    (peek,) = v["party"]["peeks"]
    assert peek["seat"] == 1
    event = next(e for e in v["events"] if e["kind"] == "usar_poder")
    assert event["power"] == "espia" and event["seat"] == 0 and event["card"] is None
    assert v["party"]["uses"] == [{"power": "espia", "seat": 0, "target": 1}]
    spectator = view(client, game)
    assert spectator["party"]["peeks"] == []  # private to the spy


def test_a_carta_trucha_is_seen_and_played_by_its_face(client):
    game = create(client)
    token = join(client, game, 0)
    v = next_mano(client, game, token)
    while v["to_act"] != 0:
        v = next_mano(client, game, token)

    def trick(g):
        mano = g.match.hand.party
        real = g.match.hand.hands[0][0]
        face = next(c for c in mano.deck if c not in g.match.hand.hands[0])
        mano.fakes[0] = {real: face}
        g.version += 1
        return real, face

    real, face = registry.run(game, trick)
    v = view(client, game, token)
    shown = [Card(c["number"], c["suit"]) for c in v["my_cards"]]
    assert face in shown and real not in shown
    play = next(a for a in v["actions"] if a["kind"] == "jugar" and Card(**a["card"]) == face)
    v = client.post(f"/api/games/{game}/act", headers=h(token), json={"action": play}).json()
    revealed = next(e for e in v["events"] if e["kind"] == "carta_trucha")
    assert Card(**revealed["card"]) == real
    assert Card(**v["seats"][0]["played"][0]) == real


def test_a_reveal_is_an_event_at_the_deal(client):
    game = create(client, {"seed": 1, "modifiers": ["envido_picante"]})
    token = join(client, game, 0)
    next_mano(client, game, token)

    def ten_points(g):
        g.match.hand = None
        g.match.score = [6, 4]
        g.deal_at = 0
        g.version += 1

    registry.run(game, ten_points)
    v = next_mano(client, game, token)
    reveal = next(e for e in v["events"] if e["kind"] == "modificador")
    assert reveal["power"] == "envido_picante" and reveal["team"] is None
    assert v["party"]["stage"]["id"] == "envido_picante"
    assert v["party"]["revealed"] == [{"id": "envido_picante", "team": None, "at": 10}]
