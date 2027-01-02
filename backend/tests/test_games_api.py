import random

from app.games import registry
from app.games.characters import CHARACTER_NAMES, FREE, Character, assign_characters
from app.truco.cards import Card, Suit
from app.truco.envido import tally
from app.truco.match import HandKind, HandRecord
from tests.test_registry import load, records

BOT = {"kind": "bot", "bot_preset": "tidy"}
HUMAN = {"kind": "human"}
PRIORITY = [
    "play",
    "quiero",
    "declare",
    "son_buenas",
    "accept_apology",
    "challenge",
    "no_quiero",
]


def create(client, seats, mode="strict") -> str:
    res = client.post("/api/games", json={"mode": mode, "seats": seats})
    assert res.status_code == 201, res.text
    return res.json()["id"]


def join(client, game, seat, name="") -> str:
    res = client.post(f"/api/games/{game}/join", json={"seat": seat, "name": name})
    assert res.status_code == 200, res.text
    return res.json()["token"]


def h(token: str | None) -> dict:
    return {"X-Seat-Token": token} if token else {}


def next_hand(client, game, token=None, since=None) -> dict:
    """The table deals once its wait is over (here, right away; the request may also find the
    wait over by itself and deal first)."""
    before = load(game).deal_step

    def deal_once(g) -> int | None:
        if g.deal_step == before and g.deal_at is not None:
            g.tick(g.deal_at)
        return g.deal_step

    assert registry.run(game, deal_once) != before, "nothing to deal"
    params = {"since": since} if since is not None else {}
    return client.get(f"/api/games/{game}", headers=h(token), params=params).json()


def deal(client, game, token=None) -> dict:
    return next_hand(client, game, token)


def near_the_end(game, *score: int) -> None:
    """Puts a game nobody has started at this score, past its first full table (15.1). A hand gives
    a point or two: a whole match over HTTP takes seconds, and `test_client_bots.py` plays
    them in every format and mode without it."""

    def ahead(session) -> None:
        session.match.score = list(score)
        session.match.pica_pica_started = True
        session.match.history.append(HandRecord(HandKind.FULL_TABLE, 0, (0, 0)))
        session.version += 1

    registry.run(game, ahead)


def post(client, game, path, token, body=None):
    return client.post(f"/api/games/{game}/{path}", headers=h(token), json=body or {})


def view(client, game, token=None, since=None) -> dict:
    params = {"since": since} if since is not None else {}
    return client.get(f"/api/games/{game}", headers=h(token), params=params).json()


def my_turn(client, game, token) -> dict:
    """The view once a hand waits on this seat.

    Bots can settle a hand before the human acts (a rival bot may answer a bot's truco, 10.1),
    so deal on until it is our turn, as a player at the table would.
    """
    v = view(client, game, token)
    for _ in range(50):
        if v["to_act"] == v["me"]:
            return v
        assert v["can_deal"], "bots should have played until it is our turn"
        v = next_hand(client, game, token)
    raise AssertionError("never our turn")


def pick(actions: list[dict]) -> dict:
    for kind in PRIORITY:
        for action in actions:
            if action["kind"] == kind:
                return action
    raise AssertionError(f"nothing to play in {actions}")


def play_until_the_end(client, game, token) -> dict:
    """Requests say the last step they have (`since`), as the app's do: without it every
    answer carries the hand so far."""
    v = view(client, game, token)
    for _ in range(3000):
        if v["result"]:
            return v
        if v["can_deal"]:
            v = next_hand(client, game, token, v["step"])
            continue
        assert v["to_act"] == v["me"], "bots should have played until it is our turn"
        move = {"action": pick(v["actions"]), "since": v["step"]}
        res = client.post(f"/api/games/{game}/act", headers=h(token), json=move)
        assert res.status_code == 200, res.text
        v = res.json()
    raise AssertionError("the match didn't end")


def test_one_human_against_bots_plays_a_full_match(client):
    game = create(client, [{**HUMAN, "name": "Ana"}] + [BOT] * 5)
    token = join(client, game, 0)
    v = my_turn(client, game, token)
    assert v["started"] and v["me"] == 0
    assert len(v["my_cards"]) == 3
    # A bot plays as its character.
    bot = v["seats"][1]
    assert v["seats"][0]["name"] == "Ana" and bot["name"] == CHARACTER_NAMES[bot["character"]]
    end = play_until_the_end(client, game, token)
    assert max(end["score"]) == 30
    assert end["result"]["winner"] in (0, 1)
    assert any(e["kind"] == "hand_end" for e in end["events"])
    # The table where a hand ends still says its kind (the UI's words go by it).
    last = [s for s in end["steps"] if any(e["kind"] == "hand_end" for e in s["events"])]
    assert last and all(s["view"]["hand_kind"] in ("full_table", "pica_pica") for s in last)


def test_interactive_match_with_bots(client):
    game = create(client, [HUMAN] + [BOT] * 5, mode="interactive")
    token = join(client, game, 0)
    end = play_until_the_end(client, game, token)
    assert max(end["score"]) == 30


def test_game_waits_for_every_human_seat(client):
    game = create(client, [HUMAN, HUMAN] + [BOT] * 4)
    first = join(client, game, 0, "Ana")
    assert not view(client, game, first)["started"]
    bad = post(client, game, "act", first, {"action": {"kind": "quiero"}})
    assert bad.status_code == 400
    second = join(client, game, 1, "Beto")
    started = view(client, game, first)
    # The table shuffles, cuts and deals the first hand like every other one.
    assert started["started"] and started["can_deal"]
    assert started["my_cards"] == [] and started["events"] == []
    deal(client, game, second)
    # Each token only sees its own seat's cards.
    a, b = view(client, game, first), view(client, game, second)
    assert a["me"] == 0 and b["me"] == 1
    assert a["my_cards"] != b["my_cards"]
    assert view(client, game)["my_cards"] == []  # spectators see no cards


def test_seats_can_only_be_joined_once_and_bots_never(client):
    game = create(client, [HUMAN] + [BOT] * 5)
    join(client, game, 0)
    taken = client.post(f"/api/games/{game}/join", json={"seat": 0})
    assert taken.status_code == 409
    assert client.post(f"/api/games/{game}/join", json={"seat": 1}).status_code == 409


def test_unknown_game_or_token(client):
    assert client.get("/api/games/nope").status_code == 404
    game = create(client, [HUMAN] + [BOT] * 5)
    join(client, game, 0)
    assert client.get(f"/api/games/{game}", headers=h("x")).status_code == 403


def test_illegal_move_is_rejected(client):
    game = create(client, [HUMAN] + [BOT] * 5)
    token = join(client, game, 0)
    v = my_turn(client, game, token)  # bots never play past a human's turn
    mine = {(c["number"], c["suit"]) for c in v["my_cards"]}
    other = next(
        {"number": n, "suit": s}
        for n in (1, 2, 3, 4, 5, 6, 7, 10, 11, 12)
        for s in ("sword", "club", "coin", "cup")
        if (n, s) not in mine
    )
    res = client.post(
        f"/api/games/{game}/act",
        headers=h(token),
        json={"action": {"kind": "play", "card": other}},
    )
    assert res.status_code == 400


def test_bots_answer_right_away(client):
    seats = [HUMAN] + [{"kind": "bot", "bot_preset": "cautious"}] * 5
    game = create(client, seats)
    token = join(client, game, 0)
    v = view(client, game, token)
    while v["to_act"] != 0 or not any(a["kind"] == "truco" for a in v["actions"]):
        if v["can_deal"]:
            v = next_hand(client, game, token)
        else:
            v = client.post(
                f"/api/games/{game}/act", headers=h(token), json={"action": pick(v["actions"])}
            ).json()
    v = client.post(
        f"/api/games/{game}/act", headers=h(token), json={"action": {"kind": "truco"}}
    ).json()
    # The answer to this truco: in pica-pica the bots may go on to the next duel and sing there.
    events = v["events"]
    mine = max(i for i, e in enumerate(events) if e["kind"] == "truco" and e["seat"] == 0)
    answered = [e for e in events[mine:] if e["kind"] in ("quiero", "no_quiero")]
    assert answered and answered[0]["seat"] % 2 == 1


def test_bots_play_a_known_preset(client):
    unknown = client.post(
        "/api/games", json={"seats": [HUMAN] + [{"kind": "bot", "bot_preset": "x"}] * 5}
    )
    assert unknown.status_code == 422
    assert client.post("/api/games", json={"seats": [BOT] * 6}).status_code == 422


def test_signals_only_in_interactive_mode(client):
    signal = {"signal": "signal_05", "spot": "lower_lip", "duration_ms": 500}
    strict = create(client, [HUMAN] + [BOT] * 5)
    token = join(client, strict, 0)
    assert (
        client.post(f"/api/games/{strict}/signal", headers=h(token), json={**signal}).status_code
        == 400
    )

    game = create(client, [HUMAN] + [BOT] * 5, mode="interactive")
    token = join(client, game, 0)
    my_turn(client, game, token)  # signals need a hand in progress
    res = client.post(f"/api/games/{game}/signal", headers=h(token), json={**signal})
    assert res.status_code == 200, res.text
    assert res.json()["signals"][0]["seat"] == 0
    wrong = {**signal, "spot": "nose"}
    assert post(client, game, "signal", token, wrong).status_code == 400
    # C.3: 08–10 (figures) and 11 (no truco cards) are not valid signals.
    for gone in (
        {"signal": "signal_08", "spot": "wrist_right"},
        {"signal": "signal_11", "spot": "eyes"},
    ):
        res = client.post(f"/api/games/{game}/signal", headers=h(token), json={**signal, **gone})
        assert res.status_code == 422


def test_a_seat_only_sees_the_signals_of_the_player_across_it_looks_at(client):
    # 14.4 / Annex C: signals are only seen face to face, so a seat sees just the player across
    # its camera is on. Seat 0 (side 0) looks across at 5, 4 or 3; seat 1 is beside it.
    game = create(client, [HUMAN] * 3 + [BOT, HUMAN, BOT], mode="interactive")
    tokens = {s: join(client, game, s) for s in (0, 1, 2, 4)}
    first = deal(client, game, tokens[0])
    assert first["started"] and first["hand_kind"] != "pica_pica"  # every seat may signal
    signal = {"signal": "signal_05", "spot": "lower_lip", "duration_ms": 3000}

    def make(seat):
        res = client.post(f"/api/games/{game}/signal", headers=h(tokens[seat]), json={**signal})
        return res.status_code

    def seen_by(seat, look=None):
        params = {"look": look} if look is not None else {}
        res = client.get(f"/api/games/{game}", headers=h(tokens[seat]), params=params)
        return {s["seat"] for s in res.json()["signals"]}

    assert make(4) == 200 and make(1) == 200
    assert seen_by(0, look=4) == {4}
    assert seen_by(0, look=5) == set()  # looking at someone else
    assert seen_by(0) == set()  # the default look is straight across: seat 5
    assert 1 not in seen_by(0, look=1)  # beside, never visible, even if asked
    assert seen_by(1) == {1, 4}  # its own, and 4 straight across
    assert view(client, game)["signals"] == []  # spectators see none: no card information


def test_the_table_sees_where_each_human_is_looking(client):
    # 14.4: signals are made face to face, so in interactive mode every seat sees which player
    # across each human is looking at, to know who can see their signals.
    game = create(client, [HUMAN, HUMAN, BOT, BOT, HUMAN, BOT], mode="interactive")
    tokens = {s: join(client, game, s) for s in (0, 1, 4)}
    assert view(client, game)["looks"] == [None] * 6  # nobody has looked yet

    def look(seat, at):
        res = client.get(f"/api/games/{game}", headers=h(tokens[seat]), params={"look": at})
        return res.json()["looks"]

    assert look(0, 4)[0] == 4
    assert look(1, 3)[:2] == [4, 3]
    assert look(0, 1)[0] == 4  # beside, not across: the look stays
    seen = look(4, 0)
    assert seen == [4, 3, None, None, 0, None]  # bots look nowhere
    assert view(client, game, tokens[1])["looks"] == seen  # kept between requests
    assert view(client, game)["looks"] == seen  # spectators see it too
    # Acting carries the look as well.
    signal = {"signal": "signal_05", "spot": "lower_lip", "duration_ms": 500, "look": 5}
    deal(client, game, tokens[0])
    client.post(f"/api/games/{game}/signal", headers=h(tokens[0]), json=signal)
    assert view(client, game)["looks"][0] == 5


def test_strict_and_one_against_one_tables_show_no_looks(client):
    strict = create(client, [HUMAN] + [BOT] * 5)
    token = join(client, strict, 0)
    res = client.get(f"/api/games/{strict}", headers=h(token), params={"look": 4})
    assert res.json()["looks"] == []
    duel = client.post(
        "/api/games", json={"mode": "interactive", "format": "pica_pica", "seats": [HUMAN, BOT]}
    ).json()["id"]
    token = join(client, duel, 0)
    res = client.get(f"/api/games/{duel}", headers=h(token), params={"look": 1})
    assert res.json()["looks"] == []


def test_played_cards_stay_on_the_table_per_seat(client):
    game = create(client, [HUMAN] + [BOT] * 5)
    token = join(client, game, 0)
    v = my_turn(client, game, token)
    # Answer whatever blocks play (a truco from a bot...) until a card can be played.
    while not any(a["kind"] == "play" for a in v["actions"]):
        v = client.post(
            f"/api/games/{game}/act", headers=h(token), json={"action": pick(v["actions"])}
        ).json()
        v = my_turn(client, game, token)
    before = {s["seat"]: len(s["played"]) for s in v["seats"]}
    card = next(a for a in v["actions"] if a["kind"] == "play")
    v = client.post(f"/api/games/{game}/act", headers=h(token), json={"action": card}).json()
    mine = v["seats"][0]["played"]
    assert len(mine) == before[0] + 1 and mine[-1] == card["card"]
    total = sum(len(s["played"]) for s in v["seats"])
    assert total == sum(len(r) for r in v["rounds"]) or v["hand_kind"] == "pica_pica"


def test_each_closed_round_is_announced(client):
    # 7: once the cards of a round are down, an event names its winning seat (none: tie).
    game = create(client, [HUMAN] + [BOT] * 5)
    token = join(client, game, 0)
    seen: list[dict] = []
    v = view(client, game, token)
    for _ in range(3000):
        seen += v["events"]
        if v["result"]:
            break
        if v["can_deal"]:
            v = next_hand(client, game, token)
        else:
            v = client.post(
                f"/api/games/{game}/act", headers=h(token), json={"action": pick(v["actions"])}
            ).json()
    rounds = [e for e in seen if e["kind"] == "round"]
    assert rounds  # a whole match closes rounds
    for e in rounds:
        assert e["number"] in (1, 2, 3)
        assert e["seat"] is None or 0 <= e["seat"] < 6


def test_view_carries_the_phase_of_the_hand(client):
    game = create(client, [HUMAN] * 6)
    assert view(client, game)["phase"] is None
    tokens = [join(client, game, s) for s in range(6)]
    assert view(client, game)["phase"] is None  # until the table deals
    v = deal(client, game, tokens[0])
    assert v["phase"] == "playing"
    seat = v["to_act"]
    res = client.post(
        f"/api/games/{game}/act", headers=h(tokens[seat]), json={"action": {"kind": "truco"}}
    )
    v = res.json()
    assert v["phase"] == "answering" and v["to_act"] == (seat + 1) % 6


def test_characters_are_never_repeated_and_choices_are_kept(client):
    seats = [{**HUMAN, "character": "rock"}, {**BOT, "character": "rock"}] + [BOT] * 4
    game = create(client, seats)
    v = view(client, game)
    characters = [s["character"] for s in v["seats"]]
    assert characters[0] == "rock"
    assert len(set(characters)) == 6
    # Lost "rock": took a free one, and its name.
    assert characters[1] != "rock"
    assert v["seats"][1]["name"] == CHARACTER_NAMES[characters[1]]


def test_characters_left_free_are_drawn_at_random():
    # A seat without a wanted character draws one of the free ones, so bot matches don't
    # always show the same faces.
    wanted = [Character.ROCK, None, None, Character.ROCK]
    drawn = {tuple(assign_characters(wanted, random.Random(seed))) for seed in range(40)}
    assert len(drawn) > 1
    for characters in drawn:
        assert characters[0] == Character.ROCK and len(set(characters)) == 4
    # Every one that everybody has can be drawn for a free seat, and no other.
    assert {c[1] for c in drawn} == set(FREE) - {Character.ROCK}


def test_nobody_gets_the_avatar_of_someone_in_other_clothes():
    wanted = [Character.ROOKIE_NEIGHBORHOOD, *[None] * 5]
    for seed in range(20):
        assert Character.ROOKIE not in assign_characters(wanted, random.Random(seed))


def test_a_skin_of_the_shop_is_worn_at_the_table(client):
    seats = [{**HUMAN, "character": "rock_santa"}, *[BOT] * 5]
    characters = [s["character"] for s in view(client, create(client, seats))["seats"]]
    assert characters[0] == "rock_santa" and "rock" not in characters
    assert CHARACTER_NAMES[Character.ROCK_SANTA] == "Rock"


def test_a_retired_avatar_is_read_as_the_one_in_its_place(client):
    # An old copy of the app may still send it, and a stored game may have it.
    old = {**HUMAN, "character": "novice_inicio"}
    game = create(client, [old, *[BOT] * 5], mode="interactive")
    assert client.get(f"/api/games/{game}").json()["seats"][0]["character"] == "novice"
    assert Character("rookie_inicio") is Character.ROOKIE


def test_bots_wear_their_marker_and_humans_none(client):
    """Bots wear the marker their seat asks for, and a human's is ignored."""
    seats = [
        {**HUMAN, "marker": "sun"},
        {**BOT, "marker": "anchor"},
        {**BOT, "marker": "moon"},
        {**BOT, "marker": "flor"},
        BOT,
        BOT,
    ]
    markers = [s["marker"] for s in view(client, create(client, seats))["seats"]]
    assert markers == [None, "anchor", "moon", "flor", None, None]
    bad = client.post("/api/games", json={"seats": [HUMAN, {**BOT, "marker": "nope"}]})
    assert bad.status_code == 422


def test_team_names_are_drawn_or_given(client):
    drawn = view(client, create(client, [HUMAN] + [BOT] * 5))["team_names"]
    assert len(drawn) == 2 and drawn[0] != drawn[1]
    res = client.post(
        "/api/games",
        json={"seats": [HUMAN] + [BOT] * 5, "team_names": [" Los Leones ", "Las Liebres"]},
    )
    assert view(client, res.json()["id"])["team_names"] == ["Los Leones", "Las Liebres"]
    bad = client.post("/api/games", json={"seats": [HUMAN] + [BOT] * 5, "team_names": ["Solo"]})
    assert bad.status_code == 422


def test_view_names_the_opener_and_the_last(client):
    game = create(client, [HUMAN] + [BOT] * 5)
    v = my_turn(client, game, join(client, game, 0))
    if v["hand_kind"] == "full_table":
        # The opener is right of the dealer; the last to play is the dealer (5.6).
        assert v["opener"] == (v["dealer"] + 1) % 6 and v["last"] == v["dealer"]
    else:
        assert {v["opener"], v["last"]} == set(v["duel"])


def test_each_move_is_a_step_with_the_table_as_the_viewer_saw_it(client):
    # Bots play right after the deal, so one response carries several moves; each comes with
    # the table right after it, so the client can show them one at a time.
    game = create(client, [HUMAN] + [BOT] * 5)
    token = join(client, game, 0)
    start = view(client, game, token)["step"]
    v = next_hand(client, game, token, since=start)
    steps = v["steps"]
    assert steps[0]["events"][0]["kind"] == "deal" and steps[0]["seat"] is None
    # The new hand is on the table from the deal on, not from the viewer's turn.
    assert len(steps[0]["view"]["my_cards"]) == 3
    assert steps[0]["view"]["seats"][0]["played"] == []
    for before, after in zip(steps, steps[1:], strict=False):
        assert after["index"] == before["index"] + 1
    for s in steps[1:]:
        assert s["seat"] != 0  # only bots moved
        card = next((e["card"] for e in s["events"] if e["kind"] == "play"), None)
        if card:
            assert card in s["view"]["seats"][s["seat"]]["played"]
    assert steps[-1]["index"] == v["step"]
    # Asking again from the latest step: nothing new.
    again = client.get(f"/api/games/{game}", headers=h(token), params={"since": v["step"]})
    assert again.json()["steps"] == []


def test_arriving_replays_the_hand_since_the_viewers_last_move(client):
    game = create(client, [HUMAN] + [BOT] * 5)
    token = join(client, game, 0)
    v = my_turn(client, game, token)
    arrived = view(client, game, token)  # no `since`: arriving at the table
    replay = arrived["steps"]
    if replay:  # bots played before our turn
        assert replay[0]["events"][0]["kind"] == "deal"
        base = arrived["base"]  # the table waiting for this hand's deal
        assert base["can_deal"] and base["hand_number"] == arrived["hand_number"] - 1
    # After our own move, arriving again replays only what came after it.
    res = post(client, game, "act", token, {"action": pick(v["actions"])})
    assert res.status_code == 200
    after = view(client, game, token)
    assert all(s["seat"] != 0 for s in after["steps"])
    if after["steps"]:
        assert after["base"] is not None
    # Spectators get steps too, without anyone's cards.
    watched = client.get(f"/api/games/{game}", params={"since": -1}).json()["steps"]
    assert watched and all(s["view"]["my_cards"] == [] for s in watched)


# --- scoring: target and call chains -----------------------------------------------------


def test_scoring_info_lists_chains_with_the_rulebook_points(client):
    info = client.get("/api/games/scoring").json()
    assert info["target"] == 30
    chains = {tuple(c["chain"]): c for c in info["chains"]}
    assert chains[("envido", "real_envido")]["quiero"] == 5
    assert chains[("envido", "real_envido")]["no_quiero"] == 2
    assert chains[("falta_envido",)]["quiero"] is None  # what the leader lacks
    assert chains[("truco", "retruco")]["family"] == "truco"


def test_game_with_custom_scoring_shows_its_target(client):
    body = {
        "seats": [HUMAN] + [BOT] * 5,
        "scoring": {"target": 18, "chains": [{"chain": ["truco"], "quiero": 3}]},
    }
    res = client.post("/api/games", json=body)
    assert res.status_code == 201, res.text
    v = view(client, res.json()["id"])
    assert v["target"] == 18 and v["lower_half_max"] == 9


def test_game_with_variants_shows_its_rules(client):
    variants = {"falta": "leader", "flor": True, "early_fold": 2, "pica_pica": "difference"}
    res = client.post("/api/games", json={"seats": [HUMAN] + [BOT] * 5, "scoring": variants})
    v = view(client, res.json()["id"])
    assert {k: v["rules"][k] for k in variants} == variants


def test_a_table_without_pica_pica_has_no_pica_pica_scoring(client):
    for fmt, seats, played in (
        ("pairs_pica_pica", 4, "difference"),
        ("pairs", 4, "sum"),
        ("pica_pica", 2, "sum"),
    ):
        body = {"format": fmt, "seats": [HUMAN] + [BOT] * (seats - 1)}
        res = client.post("/api/games", json=body | {"scoring": {"pica_pica": "difference"}})
        assert view(client, res.json()["id"])["rules"]["pica_pica"] == played


def test_default_game_plays_to_30(client):
    v = view(client, create(client, [HUMAN] + [BOT] * 5))
    assert v["target"] == 30 and v["lower_half_max"] == 15


def test_scoring_errors_are_422(client):
    seats = [HUMAN] + [BOT] * 5
    for scoring in (
        {"target": 5},
        {"falta": "siempre"},
        {"early_fold": 3},
        {"pica_pica": "resta"},
        {"chains": [{"chain": ["envido", "truco"], "quiero": 2}]},
        {"chains": [{"chain": ["truco"], "quiero": 2}, {"chain": ["truco"], "no_quiero": 1}]},
    ):
        res = client.post("/api/games", json={"seats": seats, "scoring": scoring})
        assert res.status_code == 422, scoring


def test_view_tells_each_player_their_real_tally(client):
    # The tally counts the three cards dealt (11.1), so the UI can offer it when declaring.
    game = create(client, [HUMAN, BOT, BOT, BOT, BOT, BOT], mode="interactive")
    token = join(client, game, 0)
    v = my_turn(client, game, token)
    cards = [Card(c["number"], Suit(c["suit"])) for c in v["my_cards"]]
    assert v["my_tally"] == tally(cards)
    assert view(client, game)["my_tally"] is None  # spectators see no tally


def test_envido_stakes_and_every_tally_go_in_the_log(client):
    # Every viewer's log says what an envido call is worth before it is answered, and, once
    # accepted, the envido as the table heard it (strict: said in turn from the real tallies;
    # a tally that loses is "son buenas" and never revealed, 11.5).
    game = create(client, [HUMAN] + [BOT] * 5)
    token = join(client, game, 0)
    seen_stakes = seen_result = False
    v = view(client, game, token)
    for _ in range(3000):
        if v["result"] or (seen_stakes and seen_result):
            break
        for e in view(client, game)["events"]:  # a spectator's log
            if e["kind"] in ("envido", "real_envido", "falta_envido"):
                assert e["stakes"] and len(e["stakes"]) == 3 and min(e["stakes"]) >= 1
                seen_stakes = True
            if e["kind"] == "envido_resolved" and e["tallies"]:
                said = [t for t in e["tallies"] if t is not None]
                assert len(e["tallies"]) == 6 and said
                assert e["number"] == e["tallies"][e["seat"]] == max(said)
                seen_result = True
        if v["can_deal"]:
            v = deal(client, game, token)
            continue
        v = client.post(
            f"/api/games/{game}/act", headers=h(token), json={"action": pick(v["actions"])}
        ).json()
    assert seen_stakes and seen_result


def test_each_team_has_its_last_seat(client):
    # The last to play (§2) is the last in the order; at the table each team also has its own,
    # its last player. The official one stays in `last`.
    game = create(client, [HUMAN] + [BOT] * 5)
    token = join(client, game, 0)
    v = my_turn(client, game, token)
    last_seats = v["last_seats"]
    assert [p % 2 for p in last_seats] == [0, 1]
    assert v["last"] in last_seats


def test_a_finished_match_has_its_fun_facts(client):
    game = create(client, [HUMAN] + [BOT] * 5)
    token = join(client, game, 0)
    start = view(client, game, token)
    assert start["stats"] == [] and start["player_stats"] == []
    end = play_until_the_end(client, game, token)
    keys = {f["key"]: f for f in end["stats"]}
    assert {"luckiest", "strongest_hand", "best_tally"} <= set(keys)
    assert len(keys["strongest_hand"]["cards"]) == 3
    # Every player's own summary, the same for everyone at the table and for a spectator.
    assert [p["seat"] for p in end["player_stats"]] == list(range(6))
    assert all(len(p["best_hand"]["cards"]) == 3 for p in end["player_stats"])
    winner = end["result"]["winner"]
    points = [p["points"] for p in end["player_stats"] if p["seat"] % 2 == winner]
    assert keys["mvp"]["value"] == max(points) > 0
    assert client.get(f"/api/games/{game}").json()["player_stats"] == end["player_stats"]


def test_each_deal_says_its_modality(client):
    # Full table hand or pica-pica (§2), on the deal itself so the log keeps each one's.
    game = create(client, [HUMAN] + [BOT] * 5)
    token = join(client, game, 0)
    v = my_turn(client, game, token)
    deals = [e for e in v["events"] if e["kind"] == "deal"]
    assert deals and deals[-1]["hand_kind"] in ("full_table", "pica_pica")
    assert (deals[-1]["hand_kind"] == "pica_pica") == (v["duel"] is not None)


# --- online play: tokens, the host, the deal on polls ------------------------------


def test_moves_need_the_seat_token_header(client):
    game = create(client, [HUMAN] + [BOT] * 5)
    join(client, game, 0)
    move = {"action": {"kind": "quiero"}}
    assert client.post(f"/api/games/{game}/act", json=move).status_code == 422
    bad = client.post(f"/api/games/{game}/act", headers=h("x"), json=move)
    assert bad.status_code == 403


def test_nobody_cuts_the_deal(client):
    game = create(client, [HUMAN] * 6)
    tokens = [join(client, game, s) for s in range(6)]
    v = view(client, game)
    assert v["deal_at"] > v["server_ms"] and "cutter" not in v
    res = client.post(f"/api/games/{game}/deal", headers=h(tokens[0]), json={"look": None})
    assert res.status_code in (404, 405)


def test_the_host_resets_a_seat_and_it_can_be_joined_again(client):
    res = client.post("/api/games", json={"seats": [HUMAN, HUMAN] + [BOT] * 4})
    game, host = res.json()["id"], res.json()["host_token"]
    join(client, game, 0)
    lost = join(client, game, 1)
    url = f"/api/games/{game}/seats/1/reset"
    assert client.post(url, headers={"X-Host-Token": lost}).status_code == 403
    v = client.post(url, headers={"X-Host-Token": host})
    assert v.status_code == 200 and not v.json()["seats"][1]["joined"]
    assert client.get(f"/api/games/{game}", headers=h(lost)).status_code == 403
    assert client.post(url, headers={"X-Host-Token": host}).status_code == 409  # already open
    join(client, game, 1, "Beto")
    assert view(client, game)["seats"][1]["name"] == "Beto"


def test_joining_brings_the_players_character_unless_taken(client):
    game = create(client, [HUMAN, HUMAN, {**BOT, "character": "rock"}] + [BOT] * 3)
    res = client.post(f"/api/games/{game}/join", json={"seat": 0, "character": "rock"})
    assert res.status_code == 200
    assert view(client, game)["seats"][0]["character"] != "rock"  # seat 2 has it
    mine = view(client, game)["seats"][1]["character"]
    client.post(f"/api/games/{game}/join", json={"seat": 1, "character": mine})
    assert view(client, game)["seats"][1]["character"] == mine


def test_a_poll_after_the_wait_deals(client, monkeypatch):
    """No clock runs between requests: the first request after `deal_at` deals."""
    game = create(client, [HUMAN] + [BOT] * 5)
    token = join(client, game, 0)
    waiting = view(client, game, token)
    assert waiting["deal_at"] is not None and waiting["hand_number"] == 0
    monkeypatch.setattr(registry, "now_ms", lambda: waiting["deal_at"])
    dealt = view(client, game, token)
    assert dealt["deal_at"] is None or dealt["hand_number"] >= 1
    assert any(e["kind"] == "deal" for e in dealt["events"])


def create_format(client, fmt, seats, mode="strict"):
    return client.post("/api/games", json={"mode": mode, "format": fmt, "seats": seats})


def test_pica_pica_match_one_against_one_in_both_modes(client):
    for mode in ("strict", "interactive"):
        res = create_format(client, "pica_pica", [HUMAN, BOT], mode)
        assert res.status_code == 201, res.text
        game = res.json()["id"]
        near_the_end(game, 24, 24)
        token = join(client, game, 0)
        v = my_turn(client, game, token)
        assert v["format"] == "pica_pica" and len(v["seats"]) == 2
        kinds = {a["kind"] for a in v["actions"]}
        assert "team_fold" not in kinds and "signal" not in kinds
        end = play_until_the_end(client, game, token)
        assert max(end["score"]) == 30
        assert {e["hand_kind"] for e in end["events"] if e["kind"] == "deal"} == {"pica_pica"}


def test_a_format_needs_its_number_of_seats(client):
    assert create_format(client, "pica_pica", [HUMAN] + [BOT] * 5).status_code == 422
    assert create_format(client, "rulebook", [HUMAN, BOT]).status_code == 422
    assert create_format(client, "full_table", [HUMAN, BOT]).status_code == 422
    game = create_format(client, "pica_pica", [HUMAN, HUMAN]).json()["id"]
    # a one-against-one table has no seat 2
    res = client.post(f"/api/games/{game}/join", json={"seat": 4})
    assert res.status_code == 409


def test_one_against_one_has_no_signals(client):
    game = create_format(client, "pica_pica", [HUMAN, BOT], "interactive").json()["id"]
    token = join(client, game, 0)
    my_turn(client, game, token)
    signal = {"signal": "signal_05", "spot": "lower_lip", "duration_ms": 500}
    assert post(client, game, "signal", token, signal).status_code == 400


def test_full_table_match_never_deals_pica_pica(client):
    for mode in ("strict", "interactive"):
        res = create_format(client, "full_table", [HUMAN] + [BOT] * 5, mode)
        game = res.json()["id"]
        near_the_end(game, 21, 21)  # where a rulebook table still plays pica-pica (15.1)
        token = join(client, game, 0)
        end = play_until_the_end(client, game, token)
        assert end["format"] == "full_table" and max(end["score"]) == 30
        dealt = {e["hand_kind"] for e in end["events"] if e["kind"] == "deal"}
        assert dealt == {"full_table"}


def test_pairs_match_two_against_two_in_both_modes(client):
    for mode in ("strict", "interactive"):
        res = create_format(client, "pairs", [HUMAN] + [BOT] * 3, mode)
        assert res.status_code == 201, res.text
        game = res.json()["id"]
        near_the_end(game, 21, 21)
        token = join(client, game, 0)
        v = my_turn(client, game, token)
        assert v["format"] == "pairs" and len(v["seats"]) == 4
        assert [s["team"] for s in v["seats"]] == [0, 1, 0, 1]
        kinds = {a["kind"] for a in v["actions"]}
        # Interactive: the first turn can be an envido declaration the bots started (11.4),
        # where nobody can leave the hand.
        declaring = kinds <= {"declare", "son_buenas"}
        assert "team_fold" in kinds or (mode == "interactive" and declaring)
        end = play_until_the_end(client, game, token)
        assert max(end["score"]) == 30
        assert {e["hand_kind"] for e in end["events"] if e["kind"] == "deal"} == {"full_table"}


def test_two_against_two_plays_pica_pica_in_both_modes(client):
    for mode in ("strict", "interactive"):
        res = create_format(client, "pairs_pica_pica", [HUMAN] + [BOT] * 3, mode)
        assert res.status_code == 201, res.text
        game = res.json()["id"]
        near_the_end(game, 19, 17)  # within pica-pica's points (15.1)
        token = join(client, game, 0)
        v = my_turn(client, game, token)
        assert v["format"] == "pairs_pica_pica" and v["hand_kind"] == "pica_pica"
        # Rivals across the table share a number: they play each other's duel (3.5, 15.2).
        assert [s["number"] for s in v["seats"]] == [1, 2, 2, 1]
        assert [s["in_play"] for s in v["seats"]] == [True, False, False, True]
        end = play_until_the_end(client, game, token)
        assert max(end["score"]) == 30


def test_pairs_needs_four_seats(client):
    assert create_format(client, "pairs", [HUMAN] + [BOT] * 5).status_code == 422
    assert create_format(client, "pairs", [HUMAN, BOT]).status_code == 422
    assert create_format(client, "pairs_pica_pica", [HUMAN] + [BOT] * 5).status_code == 422
    game = create_format(client, "pairs", [HUMAN] * 4).json()["id"]
    assert client.post(f"/api/games/{game}/join", json={"seat": 4}).status_code == 409


def test_an_instant_game_deals_on_the_next_request(client):
    """`speed: instant` drops the strict wait between hands: no clock to wait for."""
    res = client.post("/api/games", json={"seats": [HUMAN] + [BOT] * 5, "speed": "instant"})
    assert res.status_code == 201, res.text
    game = res.json()["id"]
    token = join(client, game, 0)
    dealt = view(client, game, token)
    assert any(e["kind"] == "deal" for e in dealt["events"])


def test_an_unknown_speed_is_rejected(client):
    res = client.post("/api/games", json={"seats": [HUMAN] + [BOT] * 5, "speed": "warp"})
    assert res.status_code == 422


def test_a_game_says_which_game_it_plays(client):
    body = {"game": "truco", "seats": [HUMAN] + [BOT] * 5}
    game = client.post("/api/games", json=body).json()["id"]
    assert view(client, game)["game"] == "truco"
    stored = load(game)
    assert stored is not None and stored.game == "truco"
    assert records()[game].game == "truco"
    # Other games have their own create route (escoba: POST /api/escoba).
    refused = client.post("/api/games", json={**body, "game": "escoba"})
    assert refused.status_code == 422
