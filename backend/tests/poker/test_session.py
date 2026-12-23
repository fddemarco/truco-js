"""Hold'em at the table (`app/games/poker/session.py`): seats, what each one sees, the steps,
the wait before a deal, hints and the end. Rules cited as (H7.1) are in
docs/reglamento-poker.md."""

import pickle
import random

import pytest

from app.games import platform
from app.games.platform import GameError
from app.games.poker.schemas import PokerCreate, PokerPlay, PokerSeatSetup
from app.games.poker.session import DEAL_WAIT_MS, FOLDED_WAIT_MS, PokerSession, config, seats
from app.poker.bots import PokerLevel

HUMAN = PokerSeatSetup(kind="human")
BOT = PokerSeatSetup(kind="bot", level=PokerLevel.FACIL)
CALL, CHECK, FOLD = (PokerPlay(kind=k) for k in ("igualar", "pasar", "irse"))


def bet(to: int, since=None) -> PokerPlay:
    return PokerPlay(kind="apostar", to=to, since=since)


def table(*setups, seed=1, **options):
    """A table with everyone seated and the first hand dealt."""
    body = PokerCreate(seats=list(setups), **options)
    game = PokerSession(
        "g", config(body), seats(body), random.Random(seed), body.speed, body.assisted
    )
    tokens = {i: game.join(i, f"P{i}") for i, s in enumerate(setups) if s.kind == "human"}
    assert game.tick(platform.now_ms())
    return game, tokens


def turn(game, tokens) -> tuple[int, str]:
    seat = game.partida.hand.to_act
    return seat, tokens[seat]


def test_the_first_hand():
    game, tokens = table(HUMAN, HUMAN, HUMAN)
    view = game.view(tokens[0])
    assert view.hand_number == 1 and (view.small, view.big) == (10, 20)
    assert view.next_blinds == [15, 30] and view.level_hands == 8
    assert view.pot == 30 and view.pots == [] and view.board == []
    assert sum(view.score) + view.pot == 3000
    did = {s.seat: s.did for s in view.seats}
    assert did[view.small_seat] == did[view.big_seat] == "ciega" and did[view.button] is None
    assert [e.kind for e in view.events] == ["reparto", "ciega", "ciega"]
    assert len(view.my_cards) == 2 and view.my_hand is not None
    assert len(view.my_hand.cards) == 2


def hidden(game) -> dict[int, set[tuple[int, str]]]:
    return {s: {(c.number, c.suit) for c in h} for s, h in game.partida.hand.holes.items()}


def cards_in(data, hand: int) -> set[tuple[int, str]]:
    """Every card of hand number `hand` anywhere in a view, as the client gets it. The table
    before its deal and older events have the last hand's."""
    if isinstance(data, list):
        return set().union(*(cards_in(v, hand) for v in data))
    if not isinstance(data, dict):
        return set()
    if data.keys() >= {"number", "suit"}:
        return {(data["number"], data["suit"])}
    if data.get("hand_number", hand) != hand:
        return set()
    if "hand_number" in data:
        deals = [i for i, e in enumerate(data["events"]) if e["kind"] == "reparto"]
        data = {**data, "events": data["events"][deals[-1] :] if deals else data["events"]}
    return set().union(*(cards_in(v, hand) for v in data.values()))


def test_nobody_sees_cards_that_werent_shown():
    """Over whole partidas: every view, with its steps and base, for every seat and for a
    spectator, has only its own cards, the board and what was shown."""
    for seed in range(4):
        game, tokens = table(HUMAN, HUMAN, HUMAN, seed=seed, stack=1000, pace=4)
        rng = random.Random(seed)
        for _ in range(250):
            hand = game.partida.hand
            holes = hidden(game)
            for me in (None, 0, 1, 2):
                view = game.view(tokens.get(me))
                seen = cards_in(view.model_dump(mode="json"), view.hand_number)
                assert len(seen) >= len(hand.board) + 2 * (me in holes)
                for seat, own in holes.items():
                    if seat != me and seat not in hand.shown:
                        assert not own & seen
                left = {(c.number, c.suit) for c in hand.deck}
                assert not left & seen
            if game.finished:
                break
            if hand.finished:
                game.tick(game.deal_at)
                continue
            seat, token = turn(game, tokens)
            options = hand.options(seat)
            moves = [CALL, CALL, FOLD] if options.call else [CHECK]
            if options.max_to:
                moves.append(bet(rng.choice([options.min_to, options.max_to])))
            game.play(token, rng.choice(moves))


def test_a_fold_ends_the_hand_and_the_table_waits_little():
    """(H7.1)"""
    game, tokens = table(HUMAN, HUMAN)
    seat, token = turn(game, tokens)
    view = game.play(token, FOLD)
    assert view.hand_over and not view.showdown and view.to_act is None
    assert view.seats[1 - seat].won == 20 and view.seats[1 - seat].cards == []
    assert view.my_hand is None and len(view.my_cards) == 2
    assert view.deal_at is not None
    wait = view.deal_at - platform.now_ms()
    assert wait <= FOLDED_WAIT_MS["normal"] + 1000 < DEAL_WAIT_MS["normal"]
    assert game.tick(view.deal_at)
    assert game.view(token).hand_number == 2


def test_all_in_the_board_comes_out_a_step_at_a_time():
    """(H7.3)"""
    game, tokens = table(HUMAN, HUMAN)
    _, token = turn(game, tokens)
    game.play(token, bet(1000))
    seat, token = turn(game, tokens)
    view = game.view(token)
    assert view.options is not None and view.options.call == 980 and view.options.max_to is None
    view = game.play(token, PokerPlay(kind="igualar", since=view.step))
    assert [s.events[0].kind for s in view.steps] == ["igualar", "calle", "calle", "calle", "pozo"]
    assert [len(s.view.board) for s in view.steps] == [0, 3, 4, 5, 5]
    first = view.steps[0].view
    assert all(len(s.cards) == 2 and s.made for s in first.seats)
    assert not first.hand_over and all(s.won == 0 for s in first.seats)
    assert view.steps[-1].view.showdown
    assert view.deal_at is None or view.deal_at - platform.now_ms() > DEAL_WAIT_MS["normal"] + 5000


def test_the_pots_leave_out_the_bets_in_front():
    game, tokens = table(HUMAN, HUMAN, HUMAN)
    _, token = turn(game, tokens)
    view = game.play(token, bet(100))
    assert view.pot == 130 and view.pots == []
    assert max(s.bet for s in view.seats) == 100
    for move in (CALL, CALL):
        _, token = turn(game, tokens)
        view = game.play(token, move)
    assert view.street == "flop" and view.pot == 300
    assert [(p.amount, len(p.seats)) for p in view.pots] == [(300, 3)]
    assert all(s.bet == 0 and s.did is None for s in view.seats)


def test_bots_play_right_after_a_person():
    game, tokens = table(HUMAN, BOT, BOT, BOT)
    for _ in range(40):
        if game.finished:
            break
        view = game.view(tokens[0])
        if view.hand_over:
            game.tick(game.deal_at)
            continue
        assert view.to_act == 0
        game.play(tokens[0], CALL if view.options.call else CHECK)


def test_a_partida_ends_with_nobody_left_to_play_it_for():
    """(H9.3) The person goes out first: the bots are placed by their chips."""
    for seed in range(30):
        game, tokens = table(HUMAN, BOT, BOT, seed=seed)
        for _ in range(200):
            if game.finished:
                break
            view = game.view(tokens[0])
            if view.hand_over:
                game.tick(game.deal_at)
                continue
            top = view.options.max_to
            game.play(tokens[0], bet(top) if top else CALL if view.options.call else CHECK)
        view = game.view(tokens[0])
        assert view.finished and view.deal_at is None
        assert sorted(s.place for s in view.seats) == [1, 2, 3]
        assert view.events[-1].kind == "resultado" and view.events[-1].seat == view.winner
        if view.seats[0].place == 3:
            left = [s for s in view.seats if s.place != 3]
            assert min(left, key=lambda s: s.place).chips == max(s.chips for s in left)
            return
    pytest.fail("the person never went out first")


def test_whoever_is_out_keeps_watching():
    game, tokens = table(HUMAN, HUMAN, HUMAN, seed=2)
    folder = game.partida.hand.big_seat
    while len(game.partida.playing) == 3:  # two all-in against each other, hand after hand
        if game.partida.hand.finished:
            game.tick(game.deal_at)
        seat, token = turn(game, tokens)
        options = game.partida.hand.options(seat)
        stay = CALL if options.call else CHECK
        game.play(
            token, FOLD if seat == folder else bet(options.max_to) if options.max_to else stay
        )
    (out,) = game.partida.places
    if game.partida.hand.finished:
        assert "afuera" in [e.kind for e in game.view(tokens[out]).events]
        game.tick(game.deal_at)
    view = game.view(tokens[out])
    assert view.seats[out].place == 3 and not view.seats[out].dealt and view.my_cards == []
    assert view.options is None and not view.finished
    with pytest.raises(GameError):
        game.play(tokens[out], CALL)
    with pytest.raises(GameError, match="out of the game"):
        game.forfeit(tokens[out])


def test_hints_are_the_same_each_time_and_can_be_played():
    game, tokens = table(HUMAN, BOT, assisted=True)
    for _ in range(30):
        view = game.view(tokens[0])
        if game.finished:
            break
        if view.hand_over:
            assert view.hint is None
            game.tick(game.deal_at)
            continue
        assert view.hint is not None and 0 <= view.hint.chance <= 100
        assert game.view(tokens[0]).hint == view.hint
        assert game.view(None).hint is None
        game.play(tokens[0], PokerPlay(kind=view.hint.kind, to=view.hint.to))
    plain, tokens = table(HUMAN, HUMAN)
    assert plain.view(turn(plain, tokens)[1]).hint is None


def test_what_the_table_refuses():
    game, tokens = table(HUMAN, HUMAN)
    seat, token = turn(game, tokens)
    for move in (CHECK, PokerPlay(kind="apostar"), bet(33), bet(5000)):
        with pytest.raises(GameError):
            game.play(token, move)
    with pytest.raises(GameError, match="turn"):
        game.play(tokens[1 - seat], CALL)
    body = PokerCreate(seats=[HUMAN, HUMAN])
    with pytest.raises(GameError, match="seats"):
        PokerSession("g", config(body), seats(body)[:1])
    broken = seats(PokerCreate(seats=[HUMAN, BOT]))
    broken[1].bot = "nope"
    with pytest.raises(GameError, match="level"):
        PokerSession("g", config(body), broken)


def test_a_bot_that_fails_still_moves(monkeypatch):
    def fail(*_):
        raise RuntimeError

    monkeypatch.setattr("app.games.poker.session.choose", fail)
    game, tokens = table(HUMAN, BOT)
    for _ in range(12):
        view = game.view(tokens[0])
        if view.hand_over:
            return
        game.play(tokens[0], CALL if view.options.call else CHECK)


def test_a_stored_game_goes_on_and_describes_itself():
    game, tokens = table(HUMAN, HUMAN)
    seat, token = turn(game, tokens)
    again = pickle.loads(pickle.dumps(game))  # noqa: S301
    assert again.play(token, CALL).seats[seat].did == "igualar"
    text = again.describe()
    assert "button" in text and "to act" in text and " of " in text
