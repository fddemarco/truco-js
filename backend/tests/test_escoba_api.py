"""Escoba's routes (`app/routers/escoba.py`) and the shared table routes on an escoba game,
on the server and offline (`app/games/local.py`, the same JSON)."""

import pytest

from tests.table_api import Api

HUMAN = {"kind": "human"}


def bot(level="normal"):
    return {"kind": "bot", "level": level}


def start(api: Api, seats, fmt="mano_a_mano", target=15, **options) -> tuple[str, list[str]]:
    body = {"format": fmt, "target": target, "seats": seats, "speed": "instant", **options}
    res = api.post("/api/escoba", body)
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
    """Every human plays its first legal move until the partida is over,
    or until `hands` hands are.

    Requests say the last step they have (`since`), as the app's do: without it every
    answer carries the hand so far.
    """
    url = f"/api/games/{game}"
    seats = {api.get(url, t).json()["me"]: t for t in tokens}
    view = api.get(url, tokens[0]).json()
    for _ in range(3000):
        if view["finished"] or view["hand_number"] > hands:
            return view
        since = {"since": view["step"]}
        mine = seats.get(view["to_act"])
        if mine is None:
            view = api.get(url, tokens[0], since).json()  # the next deal
            continue
        seen = api.get(url, mine, since).json()
        move = seen["moves"][0]
        res = api.post(
            f"/api/escoba/{game}/play",
            {"card": move["card"], "take": move["take"], "since": seen["step"]},
            mine,
        )
        assert res.status_code == 200, res.json()
        view = res.json()
    pytest.fail("the partida didn't end")


@pytest.mark.parametrize(
    ("fmt", "seats"),
    [
        ("mano_a_mano", [HUMAN, bot("dificil")]),
        ("tres", [HUMAN, bot("facil"), bot()]),
        ("parejas", [HUMAN, bot(), HUMAN, bot("dificil")]),
    ],
)
def test_a_partida_against_bots_plays_to_the_end(api, fmt, seats):
    game, tokens = start(api, seats, fmt)
    view = play_out(api, game, tokens)
    assert view["game"] == "escoba" and view["format"] == fmt
    assert view["winner"] is not None and max(view["score"]) >= 15
    assert [e["kind"] for e in view["events"]][-1] == "resultado"
    assert len(view["last_count"]) == view["teams"]


def test_the_table_is_read_and_joined_like_any_game(api):
    game, (token,) = start(api, [HUMAN, bot()])
    view = api.get(f"/api/games/{game}", token).json()
    assert view["game"] == "escoba" and view["me"] == 0 and view["started"]
    assert len(view["my_cards"]) in (2, 3)  # the bot may have played first
    spectator = api.get(f"/api/games/{game}").json()
    assert spectator["my_cards"] == [] and spectator["me"] is None
    assert api.post(f"/api/games/{game}/join", {"seat": 1}).status_code == 409


def test_bad_moves_are_400_and_other_games_404(api):
    game, tokens = start(api, [HUMAN, HUMAN], target=21)
    view = api.get(f"/api/games/{game}", tokens[0]).json()
    other = api.post("/api/games", {"format": "pica_pica", "seats": [HUMAN, {"kind": "human"}]})
    truco = other.json()["id"]
    turn, idle = tokens[view["to_act"]], tokens[1 - view["to_act"]]
    idle_card = api.get(f"/api/games/{game}", idle).json()["my_cards"][0]
    for token, card in ((idle, idle_card), (turn, idle_card), (turn, {"number": 8, "suit": "oro"})):
        res = api.post(f"/api/escoba/{game}/play", {"card": card, "take": []}, token)
        assert res.status_code == 400, res.json()
    token = turn
    move = {"card": {"number": 1, "suit": "oro"}}
    assert api.post(f"/api/escoba/{truco}/play", move, token).status_code == 404
    assert api.post(f"/api/games/{game}/act", {"action": {"kind": "jugar"}}, token).status_code in (
        403,
        404,
    )
    assert api.post(f"/api/escoba/{game}/play", move).status_code == 422  # no token


def test_a_setup_that_does_not_fit_the_format_is_422(api):
    body = {"format": "parejas", "seats": [HUMAN, bot()]}
    assert api.post("/api/escoba", body).status_code == 422
    body = {"format": "mano_a_mano", "target": 20, "seats": [HUMAN, bot()]}
    assert api.post("/api/escoba", body).status_code == 422
    body = {"format": "mano_a_mano", "seats": [bot(), bot()]}
    assert api.post("/api/escoba", body).status_code == 422


def test_an_assisted_partida_hints_the_move_on_your_turn(api):
    game, tokens = start(api, [HUMAN, HUMAN], assisted=True)
    views = [api.get(f"/api/games/{game}", t).json() for t in tokens]
    turn = next(v for v in views if v["to_act"] == v["me"])
    idle = next(v for v in views if v["to_act"] != v["me"])
    assert turn["assisted"] and idle["assisted"]
    assert turn["hint"] in turn["moves"] and idle["hint"] is None
    # the same view gives the same hint, and the hint plays
    again = api.get(f"/api/games/{game}", tokens[turn["me"]]).json()
    assert again["hint"] == turn["hint"]
    hint = turn["hint"]
    body = {"card": hint["card"], "take": hint["take"], "since": turn["step"]}
    assert api.post(f"/api/escoba/{game}/play", body, tokens[turn["me"]]).status_code == 200


def test_no_hints_unless_assisted(api):
    game, tokens = start(api, [HUMAN, HUMAN])
    views = [api.get(f"/api/games/{game}", t).json() for t in tokens]
    assert all(v["hint"] is None and not v["assisted"] for v in views)


def test_a_client_bot_seat_is_played_by_the_host_with_its_token(api):
    """The host's browser plays a client-side bot through its seat's token (from the create
    answer), with the same view and play route as a person."""
    seats = [HUMAN, {"kind": "client_bot", "client_bot": "heur"}]
    body = {"format": "mano_a_mano", "target": 15, "seats": seats, "speed": "instant"}
    res = api.post("/api/escoba", body)
    assert res.status_code == 201
    created = res.json()
    game, bot_token = created["id"], created["bot_tokens"]["1"]
    token = api.post(f"/api/games/{game}/join", {"seat": 0}).json()["token"]
    view = api.get(f"/api/games/{game}", bot_token).json()
    assert view["me"] == 1 and view["seats"][1]["kind"] == "bot"
    assert view["steps"] == [] and len(view["lifted"]) == 2
    end = play_out(api, game, [token, bot_token], hands=2)
    assert end["finished"] or end["hand_number"] == 3


def test_the_lifted_cards_are_public(api):
    game, tokens = start(api, [HUMAN, HUMAN])
    for _ in range(40):
        view = api.get(f"/api/games/{game}", tokens[0]).json()
        if any(view["lifted"]):
            break
        mine = tokens[0] if view["to_act"] == 0 else tokens[1]
        move = api.get(f"/api/games/{game}", mine).json()["moves"][0]
        api.post(f"/api/escoba/{game}/play", {"card": move["card"], "take": move["take"]}, mine)
    spectator = api.get(f"/api/games/{game}").json()
    assert spectator["lifted"] == view["lifted"] and any(view["lifted"])
    assert sum(len(p) for p in view["lifted"]) == sum(view["piles"])
    assert spectator["last_taker"] is not None


def test_a_client_bot_seat_needs_its_name(api):
    body = {"format": "mano_a_mano", "seats": [HUMAN, {"kind": "client_bot"}]}
    assert api.post("/api/escoba", body).status_code == 422
    bots = [{"kind": "client_bot", "client_bot": "heur"}] * 2
    assert api.post("/api/escoba", {"format": "mano_a_mano", "seats": bots}).status_code == 422


def test_a_modo_fiesta_partida_reveals_its_modifiers(api):
    """Modo Fiesta (docs/party-mode.md §11): the deck face down, a reveal every third of the
    target at the deal, the stage in play, A la vista's open hands."""
    party = {"modifiers": ["a_la_vista"], "seed": 3}
    game, tokens = start(api, [HUMAN, bot("dificil")], party=party)
    view = api.get(f"/api/games/{game}", tokens[0]).json()
    assert view["party"]["slots"] == 1 and view["party"]["next_at"] == 5
    assert view["party"]["revealed"] == [] and view["open_hands"] == []
    end = play_out(api, game, tokens)
    assert end["party"]["revealed"][0]["id"] == "a_la_vista"
    kinds = [e["kind"] for e in end["events"]]
    assert end["party"]["stage"]["id"] == "a_la_vista" or "modificador" in kinds


def test_a_la_vista_shows_every_hand(api):
    game, tokens = start(api, [HUMAN, HUMAN], party={"modifiers": ["a_la_vista"], "seed": 1})
    since = None
    for _ in range(200):
        view = api.get(f"/api/games/{game}", tokens[0], since).json()
        since = {"since": view["step"]}  # else each answer carries the hand so far
        if view["open_hands"]:
            break
        mine = tokens[view["to_act"]] if view["to_act"] is not None else None
        if mine is None:
            continue
        move = api.get(f"/api/games/{game}", mine, since).json()["moves"][0]
        api.post(f"/api/escoba/{game}/play", {"card": move["card"], "take": move["take"]}, mine)
    spectator = api.get(f"/api/games/{game}").json()
    assert len(spectator["open_hands"]) == 2
    assert spectator["open_hands"][0] == view["my_cards"]


def test_modo_fiesta_refuses_client_bots_and_unknown_modifiers(api):
    seats = [HUMAN, {"kind": "client_bot", "client_bot": "pimc"}]
    body = {"format": "mano_a_mano", "seats": seats, "party": {}}
    assert api.post("/api/escoba", body).status_code == 422
    body = {"format": "mano_a_mano", "seats": [HUMAN, bot()], "party": {"modifiers": ["robo"]}}
    assert api.post("/api/escoba", body).status_code == 422
