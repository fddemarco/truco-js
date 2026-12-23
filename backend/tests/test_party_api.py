"""Modo Fiesta through the API (docs/party-mode.md): setup, the catalogue, the party in the view,
using a power and its events. Strict mode only (party-mode §7)."""

from app.games import registry
from app.truco.cards import Card
from app.truco.party.base import REGISTRY
from tests.test_games_api import HUMAN, h, join, next_mano, view

BOT = {"kind": "bot", "bot_preset": "prolijo"}


def card(m: dict) -> Card:
    return Card(m["number"], m["suit"])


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
    assert set(mods) == {cls.id for cls in REGISTRY.values() if cls.drawn}
    assert mods["robo"] == {
        "id": "robo",
        "scope": "jugador",
        "kind": "carga",
        "grant": "sorteo",
        "power": 4,
        "rarity": "legendaria",
        "partners_only": False,
        "passive": False,
        "manos": 3,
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


def test_party_setup_is_refused_with_unknown_ids(client):
    body = {"format": "pica_pica", "seats": [HUMAN, BOT]}
    res = client.post("/api/games", json={**body, "party": {"modifiers": ["nope"]}})
    assert res.status_code == 422 and "nope" in res.text


def test_using_a_power_through_the_api(client):
    game = create(client)
    token = join(client, game, 0)
    _my_turn(client, game, token)
    give(game, "espia", 0)
    give(game, "espia", 1)
    v = view(client, game, token)
    uses = [a for a in v["actions"] if a["kind"] == "usar_poder"]
    assert uses and uses[0]["power"] == "espia" and uses[0]["target"] == 1
    res = client.post(f"/api/games/{game}/act", headers=h(token), json={"action": uses[0]})
    assert res.status_code == 200, res.text
    v = res.json()
    (peek,) = v["party"]["peeks"]
    assert peek["seat"] == 1
    event = next(e for e in v["events"] if e["kind"] == "usar_poder")
    assert event["power"] == "espia" and event["seat"] == 0 and event["card"] is None
    assert v["party"]["uses"] == [{"power": "espia", "seat": 0, "team": 0, "target": 1}]
    spectator = view(client, game)
    assert spectator["party"]["peeks"] == []  # private to the spy


def test_a_carta_trucha_is_seen_and_played_by_its_face(client):
    game = create(client)
    token = join(client, game, 0)
    v = _my_turn(client, game, token)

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
    play = next(a for a in v["actions"] if a["kind"] == "jugar" and card(a["card"]) == face)
    v = client.post(f"/api/games/{game}/act", headers=h(token), json={"action": play}).json()
    revealed = next(e for e in v["events"] if e["kind"] == "carta_trucha")
    assert card(revealed["card"]) == real
    assert card(v["seats"][0]["played"][0]) == real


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
    assert v["party"]["in_play"] == {
        "id": "envido_picante",
        "kind": "etapa",
        "team": None,
        "manos": 3,
        "manos_left": 3,
        "passive": False,
    }
    assert v["party"]["revealed"] == [
        {"id": "envido_picante", "team": None, "at": 10, "score": None, "odds": None}
    ]


def test_the_view_says_who_got_a_power_and_why(client):
    game = create(client, {"seed": 1, "modifiers": ["espia"]})
    token = join(client, game, 0)
    next_mano(client, game, token)

    def ten_points(g):
        g.match.hand = None
        g.match.score = [10, 0]
        g.deal_at = 0
        g.version += 1

    registry.run(game, ten_points)
    party = view(client, game, token)["party"]
    (reveal,) = party["revealed"]
    assert party["in_play"]["id"] == "espia" and party["in_play"]["team"] == reveal["team"]
    assert reveal["score"] == [10, 0]
    assert round(reveal["odds"], 2) == (0.7 if reveal["team"] == 1 else 0.3)


def _my_turn(client, game, token) -> dict:
    v = next_mano(client, game, token)
    while not can_play(v):  # seat 0 to play a card, with no canto to answer
        if v["to_act"] == 0 and v["actions"]:  # answer the bot's canto and go on
            act = v["actions"][0]
            v = client.post(f"/api/games/{game}/act", headers=h(token), json={"action": act})
            v = v.json()
        elif v["to_act"] is None:
            v = next_mano(client, game, token)
        else:
            v = view(client, game, token)
    return v


def can_play(v: dict) -> bool:
    return v["to_act"] == 0 and any(a["kind"] == "jugar" for a in v["actions"])


def _use(client, game, token, v, power: str, **match) -> dict:
    act = next(
        a
        for a in v["actions"]
        if a["power"] == power
        and all(card(a[k]) == card(val) if k == "card" else a[k] == val for k, val in match.items())
    )
    res = client.post(f"/api/games/{game}/act", headers=h(token), json={"action": act})
    assert res.status_code == 200, res.text
    return res.json()


def test_a_carta_oculta_is_marked_for_its_owner_and_face_down_for_the_rest(client):
    game = create(client)
    token = join(client, game, 0)
    v = _my_turn(client, game, token)
    give(game, "carta_oculta", 0)
    v = view(client, game, token)
    first = v["my_cards"][0]
    v = _use(client, game, token, v, "carta_oculta", card=first)
    mine = next(c for c in v["my_cards"] if card(c) == card(first))
    assert mine["effect"] == "oculta"  # the owner sees which card it is
    play = next(a for a in v["actions"] if a["kind"] == "jugar" and card(a["card"]) == card(first))
    v = client.post(f"/api/games/{game}/act", headers=h(token), json={"action": play}).json()
    if not v["rounds"] or len(v["rounds"][-1]) == 1 and v["seats"][1]["played"] == []:
        spectator = view(client, game)
        (down,) = spectator["seats"][0]["played"]
        assert down["number"] == 0 and down["effect"] == "oculta"


def test_a_carta_falsa_shows_its_face_to_the_owner_and_hides_who_holds_it(client):
    game = create(client)
    token = join(client, game, 0)
    v = _my_turn(client, game, token)
    give(game, "carta_falsa_fuerte", 0)
    v = view(client, game, token)
    use = next(a for a in v["actions"] if a["power"] == "carta_falsa_fuerte")
    res = client.post(f"/api/games/{game}/act", headers=h(token), json={"action": use})
    v = res.json()
    mine = next(c for c in v["my_cards"] if card(c) == card(use["card"]))
    assert mine["effect"] == "falsa"
    assert mine["shown_as"] == {
        "number": use["number"],
        "suit": use["suit"],
        "effect": None,
        "shown_as": None,
    }
    assert v["party"]["falsas"] == [1, 0]  # everyone knows a team holds one
    (secret,) = v["party"]["uses"]
    assert secret["seat"] is None and secret["team"] == 0  # but not which card
    spectator = view(client, game)
    assert spectator["party"]["uses"][0]["seat"] is None
    assert all(c is None or c.get("effect") is None for c in spectator["my_cards"] or [])


def test_a_pending_reaction_is_in_the_view(client):
    game = create(client)
    token = join(client, game, 0)
    _my_turn(client, game, token)
    give(game, "escudo", 0)
    give(game, "robo", 1)

    def steal(g):
        from app.truco.hand import Action, ActionKind

        hand = g.match.hand
        bot = hand.hands[1][0]
        hand.party._used.discard((0, len(hand.results)))
        g.match.hand.party.handle(
            hand, 1, Action(ActionKind.PODER, card=bot, power="robo", target=0)
        )
        g.version += 1

    registry.run(game, steal)
    v = view(client, game, token)
    assert v["party"]["reaction"] == {"seat": 0, "power": "escudo"}
    assert {a["power"] for a in v["actions"]} == {"escudo", "pasar"}


def test_the_owner_sees_its_carta_oculta_on_the_table_and_the_others_see_it_face_down(client):
    for _ in range(40):  # a table where seat 0 leads the ronda
        game = create(client)
        token = join(client, game, 0)
        v = _my_turn(client, game, token)
        if not v["seats"][1]["played"]:
            break

    def hide(g):
        hand = g.match.hand
        card = hand.hands[0][0]
        hand.party.hidden[card] = 0
        hand.party._used.add((0, 0))  # no power this ronda: only the play matters here
        g.version += 1
        return card

    hidden = registry.run(game, hide)

    def play(g):
        from app.games.views import build_view
        from app.truco.hand import Action

        g.match.hand.apply(Action.play(hidden), 0)
        g.version += 1
        # Read before the bot answers (a GET would let it play and close the ronda).
        return build_view(g, 0, None, 0), build_view(g, None, None, 0)

    mine, theirs = registry.run(game, play)
    (own,) = mine.seats[0].played
    assert (own.number, own.suit, own.effect) == (hidden.number, str(hidden.suit), "oculta")
    (down,) = theirs.seats[0].played
    assert (down.number, down.effect) == (0, "oculta")


def test_an_interactive_game_plays_modo_fiesta(client):
    game = create(client, mode="interactive")
    token = join(client, game, 0)
    v = next_mano(client, game, token)
    assert v["mode"] == "interactive" and v["party"]["slots"] == 5
