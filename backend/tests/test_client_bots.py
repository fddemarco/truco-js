"""Client-side bots: seats the host's browser plays through `/bot`, in the sim's codes."""

import random
from dataclasses import replace

import pytest

from app.games.characters import Character
from app.games.platform import Forbidden, Seat
from app.games.session import GameSession
from app.truco.codes import card_id as code_of
from app.truco.codes import code
from app.truco.config import PLAYERS as SEATS
from app.truco.config import Format, GameConfig, RuleMode
from app.truco.hand import Action
from app.truco.hand import ActionKind as K
from app.truco.party import run
from app.truco.party.base import REGISTRY
from app.truco.party.setup import PartySetup
from app.truco.scoring import REGLAMENTO, FaltaRule, PicaPicaRule, Scoring
from tests.test_games_api import BOT, HUMAN, create_format, h, join, next_mano, pick, view
from tests.test_registry import load

PLAYERS = {str(f): SEATS.get(f, 6) for f in Format}
ROCA = Character.ROCA
CLIENT_BOT = {"kind": "client_bot", "client_bot": "rl-maniac2-mem"}


def new_game(client) -> tuple[str, str, str]:
    res = create_format(client, "pica_pica", [HUMAN, CLIENT_BOT])
    assert res.status_code == 201, res.text
    body = res.json()
    assert set(body["bot_tokens"]) == {"1"}
    return body["id"], join(client, body["id"], 0), body["bot_tokens"]["1"]


def test_a_client_bot_needs_a_name(client):
    nameless = {"kind": "client_bot"}
    assert create_format(client, "pica_pica", [HUMAN, nameless]).status_code == 422


# --- every mode (docs/adr/0010-client-side-bots-play-every-mode.md) --------------------------


def host(
    fmt: str, mode: str, party: dict | None, seed: int, moves=None, scoring: Scoring = REGLAMENTO
) -> dict:
    """A partido of one person against client-side bots, played as the host's browser does:
    each bot's state is read when its turn comes and a move sent. `moves(state, contest)`
    picks it (default: a legal code at random, or none in 1 of 5 turns, as when the sim can't
    replay the mano). Returns what was seen."""
    rng = random.Random(seed)
    players = PLAYERS[fmt]
    config = GameConfig(
        mode=RuleMode(mode),
        format=Format(fmt),
        party=PartySetup(modifiers=tuple(party["modifiers"]), seed=seed) if party else None,
        scoring=scoring,
    )
    seats = [Seat("human", "Ana", ROCA)] + [
        Seat("bot", f"Bot {i}", ROCA, client_bot="champion") for i in range(1, players)
    ]
    game = GameSession("g", config, seats, random.Random(seed), speed="instant")
    me = game.join(0, "Ana")
    out: dict = {"game": game, "states": 0, "server": 0, "duels": set(), "events": set()}
    for _ in range(6000):
        if game.finished:
            break
        if game.match.hand is None:
            game.deal_at = 0
            game.tick(0)
            continue
        seat = game.match.hand.to_act
        if seat == 0:
            legal = game.match.hand.legal_actions(0)
            human = [a for a in legal if a.kind not in (K.SENA, K.RECLAMAR, K.MOSTRAR)]
            game.act(me, _as_seen(game, rng.choice(human)))
            continue
        token = game.seats[seat].token
        state = game.bot_state(token)
        assert state.to_act == seat and state.legal, (state, game.describe())
        assert state.mano is not None  # else the server plays: the browser is never asked
        out["states"] += 1
        if state.duel:
            out["duels"].add(tuple(state.duel))
        legal = [c for c in state.legal if c < 50]
        wanted = None if rng.random() < 0.2 else rng.choice(legal)
        if moves is not None:
            wanted = moves(state, game)
        game.bot_act(token, wanted)
        out["events"] |= {(e.seat, e.kind) for e in game.events}
    assert game.finished, game.describe()
    return out


def _as_seen(game, action):
    """The person names a carta trucha by its face."""
    contest = game.contest()
    if action.card is None or contest is None or contest.party is None:
        return action
    return replace(action, card=contest.party.face(0, action.card))


@pytest.mark.parametrize("mode", ["strict", "interactive"])
@pytest.mark.parametrize("fmt", list(PLAYERS))
def test_client_bots_play_a_partido_in_every_format_and_mode(fmt, mode):
    seen = [host(fmt, mode, None, seed) for seed in range(6)]
    assert all(s["states"] for s in seen)
    duels = set().union(*(s["duels"] for s in seen))
    if fmt == "parejas_pica_pica":
        assert duels == {(0, 3), (2, 1)}  # team 0's seat first (15.2)
    elif fmt == "reglamento":
        assert duels == {(0, 3), (2, 5), (4, 1)}
    else:
        assert not duels
    if mode == "interactive":
        events = set().union(*(s["events"] for s in seen))
        # The server declares their envido (11.4): the sims know no such move.
        assert any(kind in ("declarar", "son_buenas") and seat for seat, kind in events)


@pytest.mark.parametrize("mode", ["strict", "interactive"])
@pytest.mark.parametrize("fmt", list(PLAYERS))
def test_client_bots_play_with_flor(fmt, mode):
    """The server sings and answers the flores (the sims have none), and the browser is told
    the envido is over, in moves its sims can replay."""
    flores = 0
    rng = random.Random(1)

    def moves(state, game):
        nonlocal flores
        if state.flor:
            flores += 1
            assert not {40, 41, 42} & set(state.legal)
            assert not {40, 41, 42} & {code for _, code in state.moves}
        return rng.choice([c for c in state.legal if c < 50])

    events = set()
    for seed in range(6):
        events |= host(fmt, mode, None, seed, moves, Scoring(flor=True))["events"]
    assert flores
    assert any(seat and kind == "flor" for seat, kind in events)
    assert "flor_resuelta" in {kind for _, kind in events}


def test_the_browser_knows_the_tables_falta_envido():
    def falta(rule: FaltaRule) -> int:
        seats = [Seat("human", "Ana", ROCA), Seat("bot", "Bot", ROCA, client_bot="x")]
        config = GameConfig(format=Format.PICA_PICA, scoring=Scoring(falta=rule))
        game = GameSession("g", config, seats, random.Random(1))
        game.join(0, "Ana")
        game.match.score = [12, 5]
        game._deal()
        return game.bot_state(game.seats[1].token).falta

    assert [falta(rule) for rule in FaltaRule] == [0, 18, -1]


@pytest.mark.parametrize("mode", ["strict", "interactive"])
@pytest.mark.parametrize("mod_id", sorted(REGISTRY))
def test_client_bots_play_modo_fiesta_with_every_modifier(mod_id, mode, monkeypatch):
    monkeypatch.setattr(run, "reveal_step", lambda _: 1)
    # One against one and with partners; 2 v 2 with pica-pica plays both kinds of mano.
    for fmt in ("pica_pica", "parejas_pica_pica", "parejas"):
        if not REGISTRY[mod_id].available(GameConfig(mode=RuleMode(mode), format=Format(fmt))):
            continue
        if fmt == "parejas" and mod_id != "pasala":
            continue  # covered by the format before it, which Pasala isn't drawn for
        host(fmt, mode, {"modifiers": [mod_id]}, seed=5)


def test_the_browser_is_told_nothing_of_a_hidden_or_fake_card():
    """A carta oculta's real card must not reach the host's browser in the bots' moves."""
    seats = [Seat("human", "Ana", ROCA), Seat("bot", "Bot", ROCA, client_bot="x")]
    config = GameConfig(format=Format.PICA_PICA, party=PartySetup(modifiers=("carta_oculta",)))
    game = GameSession("g", config, seats, random.Random(1))
    game.join(0, "Ana")
    game._deal()
    hand = game.match.hand
    bot = game.seats[1].token
    assert game.bot_state(bot).mano is not None
    card = hand.hands[0][0]
    hand.party.hidden[card] = 0
    game.sim_moves.append((0, code_of(card)))
    state = game.bot_state(bot)
    assert state.mano is None and state.moves == [] and state.hand == []


def test_a_duelo_state_has_only_its_own_moves_and_a_fixed_falta():
    game = duelo()
    hand = game.match.hand
    first, second = hand.pairs
    for seat in first:
        if game.seats[seat].client_bot:
            state = game.bot_state(game.seats[seat].token)
            assert state.duel == sorted(first, key=lambda s: s % 2)
            assert state.falta == 6 and state.players == 4  # 15.8
            assert state.score == game.match.score
            assert all(c < 50 for c in state.legal)  # one against one: no señas
    # Whoever waits for their duelo has nothing to play yet (15.5).
    waiting = next(s for s in second if game.seats[s].client_bot)
    assert game.bot_state(game.seats[waiting].token).mano is None
    game._apply(first[0], Action(K.MAZO))
    now = game.bot_state(game.seats[waiting].token)
    assert now.moves == [] and now.score == [
        a + b for a, b in zip([6, 3], hand.points, strict=True)
    ]
    assert now.points == [0, 0]


def duelo(scoring: Scoring = REGLAMENTO) -> GameSession:
    """A 2 v 2 partido at 6-3, in a pica-pica mano just dealt."""
    seats = [Seat("human", "Ana", ROCA)] + [
        Seat("bot", f"Bot {i}", ROCA, client_bot="x") for i in (1, 2, 3)
    ]
    config = GameConfig(format=Format.PAREJAS_PICA_PICA, scoring=scoring)
    game = GameSession("g", config, seats, random.Random(2))
    game.join(0, "Ana")
    game._deal()
    game._apply(game.match.hand.to_act, Action(K.NOS_VAMOS))
    game.match.score = [6, 3]
    game.match.pica_pica_started = True
    game._deal()
    return game


def test_by_difference_no_duelo_reaches_the_target_in_the_sims():
    """The sims end the partido at the target; where only the difference of the whole mano
    scores, the browser is told a lower score with the same lead."""
    game = duelo(Scoring(pica_pica=PicaPicaRule.DIFERENCIA))
    hand = game.match.hand
    seat = next(s for s in hand.current.seats if game.seats[s].client_bot)
    token = game.seats[seat].token
    assert game.bot_state(token).score == [6, 3]
    hand.current.scores = (31, 24)
    state = game.bot_state(token)
    assert state.score == [19, 12] and state.score[0] + 10 < state.target


@pytest.mark.parametrize("mode", ["strict", "interactive"])
@pytest.mark.parametrize("fmt", ["reglamento", "parejas_pica_pica"])
def test_client_bots_play_the_pica_pica_by_difference(fmt, mode):
    scoring = Scoring(pica_pica=PicaPicaRule.DIFERENCIA)
    games = [host(fmt, mode, None, seed, scoring=scoring)["game"] for seed in range(4)]
    manos = [r for g in games for r in g.match.history if r.kind == "pica_pica"]
    assert manos and all(min(r.points) == 0 for r in manos)


def test_a_withdrawn_canto_leaves_the_bots_moves():
    """After a pardon (10.3) the sims replay the mano as if the canto was never sung."""
    seats = [Seat("human", "Ana", ROCA), Seat("bot", "Bot", ROCA, client_bot="x")]
    config = GameConfig(mode=RuleMode.INTERACTIVE, format=Format.PICA_PICA)
    for seed in range(10):
        game = GameSession("g", config, seats, random.Random(seed))
        game.join(0, "Ana")
        game._deal()
        if game.match.hand.to_act == 0:
            break
    me = game.seats[0].token
    game.act(me, Action(K.TRUCO))
    assert game.sim_moves == [(0, 43)]
    game.act(me, Action(K.PERDON))  # the server's bot accepts for its seat
    assert game.sim_moves == [] and game.match.hand.to_act == 0
    assert game.match.hand.truco_level == 0


def test_a_person_cant_have_the_server_play_their_seat():
    game = duelo()
    game.match.hand.current.turn = 0
    assert game.match.hand.to_act == 0
    with pytest.raises(Forbidden):
        game.bot_act(game.seats[0].token, None)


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
        assert state["score"] == list(contest.scores)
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


def test_interactive_bots_sign_their_partner_without_a_step(client):
    # Seat 0 is human; 2 is their partner (2-2 layout: 2 and 3 across).
    seats = [HUMAN, CLIENT_BOT, CLIENT_BOT, CLIENT_BOT]
    body = create_format(client, "parejas", seats, mode="interactive").json()
    game, token = body["id"], join(client, body["id"], 0)
    bots = {int(k): t for k, t in body["bot_tokens"].items()}
    url = f"/api/games/{game}/bot"
    for _ in range(400):
        v = view(client, game, token)
        if v["can_deal"]:
            next_mano(client, game, token, v["step"])
            continue
        seat = v["to_act"]
        if seat == 0:
            client.post(
                f"/api/games/{game}/act", headers=h(token), json={"action": pick(v["actions"])}
            )
            continue
        state = client.get(url, headers=h(bots[seat])).json()
        if seat == 2 and 50 in state["legal"]:
            break
        legal = [c for c in state["legal"] if c < 50]
        client.post(url, headers=h(bots[seat]), json={"action": legal[0]})
    else:
        pytest.fail("the partner never had a turn")
    before = view(client, game, token)
    state = client.post(url, headers=h(bots[2]), json={"action": 50}).json()
    assert state["to_act"] == 2 and state["moves"][-1] == [2, 50]
    after = view(client, game, token)
    assert after["senas_seen"][-1]["seat"] == 2 and after["senas_seen"][-1]["sena"] == "sena_01"
    assert after["senas"] == [] and after["step"] == before["step"]
    assert view(client, game)["senas_seen"] == []  # a spectator sees none
    assert client.get(url, headers=h(bots[3])).json()["seen"] == []  # beside it (14.4)
    # And the other way round: the bots may notice the person's, only by chance.
    sena = {"sena": "sena_05", "spot": "labio_inferior", "duration_ms": 500}
    assert client.post(f"/api/games/{game}/sena", headers=h(token), json=sena).status_code == 200
    seen = client.get(url, headers=h(bots[2])).json()["seen"]
    assert [x[:2] for x in seen] in ([], [[0, 4]])
    # The one beside the person never sees theirs. The partner's, across the table, it may notice.
    seen = client.get(url, headers=h(bots[1])).json()["seen"]
    assert [x for x in seen if x[0] == 0] == []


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


def test_every_table_has_a_sim_state_for_hints(client):
    for fmt, seats, mode in (
        ("pica_pica", [HUMAN, BOT], "interactive"),
        ("reglamento", [HUMAN, BOT, BOT, BOT, BOT, BOT], "strict"),
    ):
        res = create_format(client, fmt, seats, mode)
        assert res.status_code == 201, res.text
        game = res.json()["id"]
        token = join(client, game, 0)
        # The server's bots may end a mano before the player's turn (a truco nobody wants), and
        # between manos there is no hand to read: deal until one waits for the player.
        for _ in range(50):
            if not next_mano(client, game, token)["can_deal"]:
                break
        res = client.get(f"/api/games/{game}/sim", headers=h(token))
        assert res.status_code == 200 and len(res.json()["hand"]) == 3
