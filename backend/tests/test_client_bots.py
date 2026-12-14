"""Client-side bots: seats the host's browser plays through `/bot`, in the sim's codes."""

from app.truco.codes import code
from tests.test_games_api import HUMAN, create_format, h, join, next_mano, pick, view
from tests.test_registry import load

CLIENT_BOT = {"kind": "client_bot", "client_bot": "rl-maniac2-mem"}


def new_game(client) -> tuple[str, str, str]:
    res = create_format(client, "pica_pica", [HUMAN, CLIENT_BOT])
    assert res.status_code == 201, res.text
    body = res.json()
    assert set(body["bot_tokens"]) == {"1"}
    return body["id"], join(client, body["id"], 0), body["bot_tokens"]["1"]


def test_only_strict_pica_pica_has_client_bots(client):
    assert create_format(client, "pica_pica", [HUMAN, CLIENT_BOT], "interactive").status_code == 422
    assert create_format(client, "parejas", [HUMAN, CLIENT_BOT, HUMAN, HUMAN]).status_code == 422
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
            v = next_mano(client, game, token)
            manos += 1
            continue
        if v["to_act"] == 0:
            res = client.post(
                f"/api/games/{game}/act", headers=h(token), json={"action": pick(v["actions"])}
            )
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
        v = view(client, game, token)
    assert v["result"] and max(v["score"]) >= 30 and manos > 1
