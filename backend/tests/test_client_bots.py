"""Client-side bots: seats the host's browser plays through `/bot`, in the sim's codes."""

from app.truco.codes import card_id as code_of
from app.truco.codes import code
from tests.test_games_api import BOT, HUMAN, create_format, h, join, next_mano, pick, view
from tests.test_registry import load

CLIENT_BOT = {"kind": "client_bot", "client_bot": "rl-maniac2-mem"}


def new_game(client) -> tuple[str, str, str]:
    res = create_format(client, "pica_pica", [HUMAN, CLIENT_BOT])
    assert res.status_code == 201, res.text
    body = res.json()
    assert set(body["bot_tokens"]) == {"1"}
    return body["id"], join(client, body["id"], 0), body["bot_tokens"]["1"]


def test_only_strict_pica_pica_parejas_and_redonda_have_client_bots(client):
    assert create_format(client, "pica_pica", [HUMAN, CLIENT_BOT], "interactive").status_code == 422
    four = [HUMAN, CLIENT_BOT, HUMAN, HUMAN]
    assert create_format(client, "parejas", four, "interactive").status_code == 422
    assert create_format(client, "parejas", four).status_code == 201
    six = [HUMAN, CLIENT_BOT, HUMAN, HUMAN, HUMAN, HUMAN]
    assert create_format(client, "redonda", six).status_code == 201
    assert create_format(client, "reglamento", six).status_code == 422  # redondas + pica-pica
    nameless = {"kind": "client_bot"}
    assert create_format(client, "pica_pica", [HUMAN, nameless]).status_code == 422


def test_the_seat_is_a_bot_that_waits_for_the_host(client):
    game, token, bot = new_game(client)
    v = view(client, game, token)
    assert v["seats"][1]["kind"] == "bot" and v["seats"][1]["joined"]
    assert v["started"]
    # The server never plays it: once it is its turn, the table waits.
    for _ in range(20):
        if v["can_deal"]:
            v = next_mano(client, game, token)
        if v["to_act"] == 1:
            break
        action = {"action": pick(v["actions"])}
        v = client.post(f"/api/games/{game}/act", headers=h(token), json=action).json()
    assert v["to_act"] == 1
    assert view(client, game, token)["to_act"] == 1


def test_a_human_token_has_no_bot_state_and_the_bot_waits_its_turn(client):
    game, token, bot = new_game(client)
    assert client.get(f"/api/games/{game}/bot", headers=h(token)).status_code == 403
    v = view(client, game, token)
    if v["to_act"] != 1:  # the bot moves only in its turn
        res = client.post(f"/api/games/{game}/bot", headers=h(bot), json={"action": 48})
        assert res.status_code == 400


def test_a_partido_played_through_the_bot_endpoint(client):
    game, token, bot = new_game(client)
    v = view(client, game, token)
    manos = 0
    for _ in range(3000):
        if v["result"]:
            break
        if v["can_deal"]:
            v = next_mano(client, game, token, v["step"])
            manos += 1
            continue
        if v["to_act"] == 0:
            move = {"action": pick(v["actions"]), "since": v["step"]}
            res = client.post(f"/api/games/{game}/act", headers=h(token), json=move)
            assert res.status_code == 200, res.text
            v = res.json()
            continue
        state = client.get(f"/api/games/{game}/bot", headers=h(bot)).json()
        g = load(game)
        contest = g.match.hand
        # What the seat knows: its own cards, the score at the deal, every move, the points.
        assert state["to_act"] == 1 and state["mano"] == contest.mano
        assert len(state["hand"]) == 3 and state["points"] == list(contest.points)
        assert state["score"] == g.sim_score
        played = [c for s, c in state["moves"] if c < 40]
        assert len(played) == sum(len(r) for r in contest.rounds)
        legal = sorted(code(a) for a in contest.legal_actions(1))
        assert state["legal"] == legal
        e = contest.envido
        if e is not None and e.accepted:
            assert state["said"] == [-1 if e.tantos.get(s) is None else e.tantos[s] for s in (0, 1)]
        else:
            assert state["said"] == [-1, -1]
        # Wrong moves are refused; the human can't use the bot's endpoint for its seat.
        url = f"/api/games/{game}/bot"
        assert client.post(url, headers=h(bot), json={"action": 99}).status_code == 422
        illegal = next(c for c in range(49) if c not in legal)
        assert client.post(url, headers=h(bot), json={"action": illegal}).status_code == 400
        res = client.post(url, headers=h(bot), json={"action": legal[0]})
        assert res.status_code == 200, res.text
        after = res.json()
        assert after["moves"] == [] or after["moves"][-1] == [1, legal[0]] or after["mano"] is None
        v = view(client, game, token, v["step"])
    assert v["result"] and max(v["score"]) >= 30 and manos > 1


def test_a_parejas_partido_played_by_team_bots_and_senas_stay_private(client):
    # Seat 0 is human; 1, 2 (the human's partner) and 3 are client-side bots.
    res = create_format(client, "parejas", [HUMAN, CLIENT_BOT, CLIENT_BOT, CLIENT_BOT])
    assert res.status_code == 201, res.text
    body = res.json()
    game, token = body["id"], join(client, body["id"], 0)
    bots = {int(k): t for k, t in body["bot_tokens"].items()}
    assert set(bots) == {1, 2, 3}
    url = f"/api/games/{game}/bot"
    v = view(client, game, token)
    signalled = False
    for _ in range(4000):
        if v["result"]:
            break
        if v["can_deal"]:
            v = next_mano(client, game, token, v["step"])
            continue
        seat = v["to_act"]
        if seat == 0:
            move = {"action": pick(v["actions"]), "since": v["step"]}
            v = client.post(f"/api/games/{game}/act", headers=h(token), json=move).json()
            continue
        state = client.get(url, headers=h(bots[seat])).json()
        assert state["players"] == 4 and len(state["said"]) == 4
        # Nobody else's seña is in the moves: only what this seat noticed, in `seen`.
        assert all(s == seat or c < 50 for s, c in state["moves"])
        if seat == 2 and not signalled and 50 in state["legal"]:
            state = client.post(url, headers=h(bots[2]), json={"action": 50}).json()
            assert state["moves"][-1] == [2, 50]
            signalled = True
            # Seat 3 sits on seat 2's side (2-2 layout): it never sees the seña.
            assert client.get(url, headers=h(bots[3])).json()["seen"] == []
            continue
        legal = [c for c in state["legal"] if c < 50]
        res = client.post(url, headers=h(bots[seat]), json={"action": legal[0]})
        assert res.status_code == 200, res.text
        v = view(client, game, token, v["step"])
    assert v["result"] and signalled


def test_a_move_brings_the_state_of_the_hosts_bot_that_plays_next(client):
    # Seat 0 is human; 1, 2 and 3 are client-side bots.
    res = create_format(client, "parejas", [HUMAN, CLIENT_BOT, CLIENT_BOT, CLIENT_BOT])
    body = res.json()
    game, token = body["id"], join(client, body["id"], 0)
    bots = {int(k): t for k, t in body["bot_tokens"].items()}
    url = f"/api/games/{game}/bot"
    brought = 0
    for _ in range(200):
        v = view(client, game, token)
        if v["result"] or brought >= 5:
            break
        if v["can_deal"]:
            next_mano(client, game, token)
            continue
        seat = v["to_act"]
        if seat == 0:
            action = {"action": pick(v["actions"])}
            client.post(f"/api/games/{game}/act", headers=h(token), json=action)
            continue
        others = [t for s, t in bots.items() if s != seat]
        legal = client.get(url, headers=h(bots[seat])).json()["legal"]
        move = {"action": legal[0], "then": others}
        state = client.post(url, headers=h(bots[seat]), json=move).json()
        turn = state["to_act"]
        if turn in bots and turn != seat:
            assert state["next"] == client.get(url, headers=h(bots[turn])).json()
            brought += 1
        else:
            assert state["next"] is None
    assert brought >= 5


def test_a_move_never_brings_a_state_its_tokens_dont_open(client):
    res = create_format(client, "parejas", [HUMAN, CLIENT_BOT, CLIENT_BOT, CLIENT_BOT])
    body = res.json()
    game, token = body["id"], join(client, body["id"], 0)
    bots = {int(k): t for k, t in body["bot_tokens"].items()}
    url = f"/api/games/{game}/bot"
    passed = 0
    for _ in range(100):
        v = view(client, game, token)
        if v["result"] or passed >= 5:
            break
        if v["can_deal"]:
            next_mano(client, game, token)
            continue
        seat = v["to_act"]
        if seat == 0:
            action = {"action": pick(v["actions"])}
            client.post(f"/api/games/{game}/act", headers=h(token), json=action)
            continue
        legal = client.get(url, headers=h(bots[seat])).json()["legal"]
        # A person's token (seat 0's) and a wrong one open nothing.
        move = {"action": legal[0], "then": [token, "nope"]}
        state = client.post(url, headers=h(bots[seat]), json=move).json()
        assert state["next"] is None
        passed += state["to_act"] not in (None, seat)
    assert passed >= 5


def test_a_player_reads_their_own_seat_in_sim_codes_for_assisted_hints(client):
    game, token, bot = new_game(client)
    url = f"/api/games/{game}/sim"
    v = view(client, game, token)
    for _ in range(200):
        if v["can_deal"]:
            v = next_mano(client, game, token)
        if v["to_act"] == 0:
            break
        state = client.get(f"/api/games/{game}/bot", headers=h(bot)).json()
        v = client.post(
            f"/api/games/{game}/bot", headers=h(bot), json={"action": state["legal"][0]}
        ).json()
        v = view(client, game, token)
    assert v["to_act"] == 0
    state = client.get(url, headers=h(token)).json()
    contest = load(game).match.hand
    # The same state a bot's seat gets, for the player's own seat: their cards, their moves.
    assert state["seat"] == 0 and state["to_act"] == 0
    assert state["hand"] == [code_of(c) for c in contest.dealt[0]]
    assert state["legal"] == sorted(code(a) for a in contest.legal_actions(0))
    # The bot's seat reads its own too; nobody reads another seat.
    assert client.get(url, headers=h(bot)).json()["seat"] == 1
    assert client.get(url, headers={"X-Seat-Token": "nope"}).status_code in (401, 403, 404)


def test_no_sim_state_where_moves_have_no_codes(client):
    for fmt, seats, mode in (
        ("pica_pica", [HUMAN, BOT], "interactive"),
        ("reglamento", [HUMAN, BOT, BOT, BOT, BOT, BOT], "strict"),
    ):
        res = create_format(client, fmt, seats, mode)
        assert res.status_code == 201, res.text
        game = res.json()["id"]
        token = join(client, game, 0)
        assert client.get(f"/api/games/{game}/sim", headers=h(token)).status_code == 403
