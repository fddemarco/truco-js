"""Chinchón's routes (`app/routers/chinchon.py`) and the shared table routes on a chinchón
game, on the server and offline (`app/games/local.py`, the same JSON)."""

import pytest

from tests.table_api import Api

HUMAN = {"kind": "human"}


def bot(level="normal"):
    return {"kind": "bot", "level": level}


def start(api: Api, seats, **options) -> tuple[str, list[str]]:
    res = api.post("/api/chinchon", {"seats": seats, "speed": "instant", **options})
    assert res.status_code == 201, res.json()
    game = res.json()["id"]
    tokens = []
    for i, s in enumerate(seats):
        if s["kind"] == "human":
            joined = api.post(f"/api/games/{game}/join", {"seat": i, "name": f"P{i}"})
            assert joined.status_code == 200, joined.json()
            tokens.append(joined.json()["token"])
    return game, tokens


def play_out(api: Api, game: str, tokens: list[str], hands: int = 1000) -> dict:
    """Every human cuts when it can, else plays its first legal move, until the end,
    or until `hands` hands are over.

    Requests say the last step they have (`since`), as the app's do: without it every
    answer carries the hand so far.
    """
    url = f"/api/games/{game}"
    seats = {api.get(url, t).json()["me"]: t for t in tokens}
    view = api.get(url, tokens[0]).json()
    for _ in range(5000):
        if view["finished"] or view["hand_number"] > hands:
            return view
        since = {"since": view["step"]}
        mine = seats.get(view["to_act"])
        if mine is None:
            view = api.get(url, tokens[0], since).json()  # the next deal
            continue
        seen = api.get(url, mine, since).json()
        moves = seen["moves"]
        move = next((m for m in moves if m["kind"] == "cortar"), moves[0])
        body = {"kind": move["kind"], "source": move["source"], "card": move["card"]}
        res = api.post(f"/api/chinchon/{game}/play", {**body, "since": seen["step"]}, mine)
        assert res.status_code == 200, res.json()
        view = res.json()
    pytest.fail("the partida didn't end")


@pytest.mark.parametrize(
    ("seats", "options"),
    [
        ([HUMAN, bot("dificil")], {}),
        ([HUMAN, bot("facil"), bot()], {"deck": 40, "limit": 101}),
        ([HUMAN, bot(), HUMAN, bot("dificil")], {"deck": 48, "reenganche": True}),
    ],
)
def test_a_partida_against_bots_plays_to_the_end(api, seats, options):
    game, tokens = start(api, seats, **options)
    view = play_out(api, game, tokens)
    assert view["game"] == "chinchon" and view["deck"] == options.get("deck", 50)
    assert view["winner"] is not None
    assert [e["kind"] for e in view["events"]][-1] == "resultado"
    assert view["last_hand"] is not None


def test_the_table_is_read_and_joined_like_any_game(api):
    game, (token,) = start(api, [HUMAN, bot()])
    view = api.get(f"/api/games/{game}", token).json()
    assert view["game"] == "chinchon" and view["me"] == 0 and view["started"]
    if view["phase"] == "terminada":
        # The bot may cut on its first turn: the hand is over and counted before ours.
        assert view["my_cards"] == [] and view["last_hand"] is not None
    else:
        assert len(view["my_cards"]) in (7, 8)
    spectator = api.get(f"/api/games/{game}").json()
    assert spectator["my_cards"] == [] and spectator["me"] is None
    assert api.post(f"/api/games/{game}/join", {"seat": 1}).status_code == 409


def test_bad_moves_are_400_and_other_games_404(api):
    game, tokens = start(api, [HUMAN, HUMAN])
    view = api.get(f"/api/games/{game}", tokens[0]).json()
    other = api.post("/api/games", {"format": "pica_pica", "seats": [HUMAN, HUMAN]})
    truco = other.json()["id"]
    turn, idle = tokens[view["to_act"]], tokens[1 - view["to_act"]]
    draw = {"kind": "robar", "source": "mazo"}
    assert api.post(f"/api/chinchon/{game}/play", draw, idle).status_code == 400
    card = api.get(f"/api/games/{game}", turn).json()["my_cards"][0]
    throw = {"kind": "tirar", "card": card}
    assert api.post(f"/api/chinchon/{game}/play", throw, turn).status_code == 400  # draw first
    assert api.post(f"/api/chinchon/{truco}/play", draw, turn).status_code == 404
    assert api.post(f"/api/chinchon/{game}/play", draw).status_code == 422  # no token
    assert api.post(f"/api/chinchon/{game}/play", draw, turn).status_code == 200


def test_a_setup_that_does_not_fit_is_422(api):
    assert api.post("/api/chinchon", {"seats": [HUMAN]}).status_code == 422
    assert api.post("/api/chinchon", {"seats": [HUMAN] * 5}).status_code == 422
    assert api.post("/api/chinchon", {"seats": [HUMAN, bot()], "deck": 44}).status_code == 422
    assert api.post("/api/chinchon", {"seats": [bot(), bot()]}).status_code == 422


def test_an_assisted_partida_hints_the_move_on_your_turn(api):
    game, tokens = start(api, [HUMAN, HUMAN], assisted=True)
    views = [api.get(f"/api/games/{game}", t).json() for t in tokens]
    turn = next(v for v in views if v["to_act"] == v["me"])
    idle = next(v for v in views if v["to_act"] != v["me"])
    assert turn["assisted"] and idle["assisted"] and idle["hint"] is None
    token = tokens[turn["me"]]
    for _ in range(2):  # robar, then tirar or cortar: each hinted, each legal
        hint = turn["hint"]
        assert hint in turn["moves"]
        assert api.get(f"/api/games/{game}", token).json()["hint"] == hint
        body = {"kind": hint["kind"], "source": hint["source"], "card": hint["card"]}
        res = api.post(f"/api/chinchon/{game}/play", {**body, "since": turn["step"]}, token)
        assert res.status_code == 200, res.json()
        turn = res.json()
    assert turn["hint"] is None or turn["to_act"] == turn["me"]


def test_no_hints_unless_assisted(api):
    game, tokens = start(api, [HUMAN, HUMAN])
    views = [api.get(f"/api/games/{game}", t).json() for t in tokens]
    assert all(v["hint"] is None and not v["assisted"] for v in views)


def test_a_client_bot_seat_is_played_by_the_host_with_its_token(api):
    """The host's browser plays a client-side bot through its seat's token (from the create
    answer), with the same view and play route as a person."""
    seats = [HUMAN, {"kind": "client_bot", "client_bot": "heur"}]
    created = api.post("/api/chinchon", {"seats": seats, "speed": "instant"}).json()
    game, bot_token = created["id"], created["bot_tokens"]["1"]
    token = api.post(f"/api/games/{game}/join", {"seat": 0}).json()["token"]
    view = api.get(f"/api/games/{game}", bot_token).json()
    assert view["me"] == 1 and view["seats"][1]["kind"] == "bot" and view["steps"] == []
    assert view["pozo_cards"] == [view["pozo"]] and view["known"] == [[], []]
    end = play_out(api, game, [token, bot_token], hands=2)
    assert end["finished"] or end["hand_number"] == 3


def test_cards_taken_from_the_pozo_are_known_until_thrown(api):
    game, tokens = start(api, [HUMAN, HUMAN])
    view = api.get(f"/api/games/{game}").json()
    seat = view["to_act"]
    mine = tokens[seat]
    top = view["pozo"]
    api.post(f"/api/chinchon/{game}/play", {"kind": "robar", "source": "pozo"}, mine)
    view = api.get(f"/api/games/{game}", tokens[1 - seat]).json()
    assert view["known"][seat] == [top] and view["pozo_cards"] == []
    throw = next(c for c in api.get(f"/api/games/{game}", mine).json()["my_cards"] if c != top)
    if throw["suit"] == "comodin":  # a comodín can't go to the pozo
        cards = api.get(f"/api/games/{game}", mine).json()["my_cards"]
        throw = next(c for c in cards if c != top and c["suit"] != "comodin")
    api.post(f"/api/chinchon/{game}/play", {"kind": "tirar", "card": throw}, mine)
    view = api.get(f"/api/games/{game}").json()
    assert view["known"][seat] == [top] and view["pozo_cards"] == [throw]


def test_a_client_bot_seat_needs_its_name(api):
    assert api.post("/api/chinchon", {"seats": [HUMAN, {"kind": "client_bot"}]}).status_code == 422


def test_a_modo_fiesta_partida_reveals_its_modifiers(api):
    """Modo Fiesta (docs/party-mode.md §11): a reveal every two hands, at the deal."""
    party = {"modifiers": ["corte_libre", "doble_o_nada"], "seed": 2}
    game, tokens = start(api, [HUMAN, bot("dificil")], party=party)
    view = api.get(f"/api/games/{game}", tokens[0]).json()
    assert view["party"]["slots"] == 2 and view["party"]["next_at"] == 2
    end = play_out(api, game, tokens)
    revealed = [r["id"] for r in end["party"]["revealed"]]
    assert set(revealed) <= {"corte_libre", "doble_o_nada"}
    assert end["party"]["progress"] >= 2 * len(revealed)


def test_modo_fiesta_refuses_client_bots_and_unknown_modifiers(api):
    seats = [HUMAN, {"kind": "client_bot", "client_bot": "heur"}]
    assert api.post("/api/chinchon", {"seats": seats, "party": {}}).status_code == 422
    body = {"seats": [HUMAN, bot()], "party": {"modifiers": ["robo"]}}
    assert api.post("/api/chinchon", body).status_code == 422
