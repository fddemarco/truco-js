"""Hold'em's rules (`app/poker/game.py`), cited as in docs/reglamento-poker.md."""

import random

import pytest

from app.poker.game import (
    IGUALAR,
    IRSE,
    PASAR,
    STACKS,
    Config,
    Hand,
    Move,
    Options,
    Partida,
    PokerError,
    Pot,
    Street,
    blinds,
)
from tests.poker.test_hands import cards

FILLER = "2c 3d 4h 6s 7c"  # nothing for anyone who matters


def to(amount: int) -> Move:
    return Move("apostar", amount)


def deal(stacks, holes=None, board=FILLER, big=20) -> Hand:
    """A hand with seat 0 on the button. `holes` is by turn: the small blind's cards first."""
    n = len(stacks)
    small = 0 if n == 2 else 1
    order = [(small + i) % n for i in range(n)]
    if holes is None:
        rest = ["8s", "9s", "Ts", "Js", "Qs", "Ks", "8h", "9h", "Th", "Jh", "Qh", "Kh"]
        holes = [f"{rest[i]} {rest[i + 6]}" for i in range(n)]
    pairs = [cards(h) for h in holes]
    out = [p[0] for p in pairs] + [p[1] for p in pairs] + cards(board)
    return Hand(
        tuple(range(n)), list(stacks), 0, small, order[1], big // 2, big, list(reversed(out))
    )


def play(hand: Hand, *moves: Move) -> None:
    """The moves in turn, with the table's own part done as soon as it is due."""
    for move in moves:
        assert hand.to_act is not None
        hand.play(hand.to_act, move)
        while hand.due:
            hand.advance()


def kinds(hand: Hand) -> list[str]:
    return [e.kind for e in hand.events]


# --- the button, the blinds and the order ---------------------------------------------------


def test_the_blinds_and_who_speaks_first():
    """(H2.2, H3.1, H3.4)"""
    hand = deal([1000] * 4)
    assert (hand.button, hand.small_seat, hand.big_seat) == (0, 1, 2)
    assert hand.stacks == [1000, 990, 980, 1000] and hand.pot == 30
    assert all(len(h) == 2 for h in hand.holes.values())
    assert hand.to_act == 3
    play(hand, IGUALAR, IGUALAR, IGUALAR)
    assert hand.to_act == 2  # the big blind speaks last, and may raise
    assert hand.options(2) == Options(0, 40, 1000)
    play(hand, PASAR)
    assert hand.street == Street.FLOP and len(hand.board) == 3
    assert hand.to_act == 1  # after the flop, whoever follows the button


def test_one_against_one_the_button_is_the_small_blind():
    """(H2.3, H3.4)"""
    hand = deal([1000, 1000])
    assert (hand.button, hand.small_seat, hand.big_seat) == (0, 0, 1)
    assert hand.to_act == 0
    play(hand, IGUALAR, PASAR)
    assert hand.to_act == 1  # and it speaks last from the flop on


def test_the_big_blind_goes_round_without_skipping_anyone():
    """(H2.4) Nobody pays it twice in a row, even as players go out."""
    rng = random.Random(1)
    for _ in range(60):
        partida = Partida(Config(rng.randint(3, 6)), rng)
        before = None
        while not partida.finished:
            seats = partida.playing
            hand = partida.deal()
            if before is not None:
                after = [s for s in seats if s > before] or seats
                assert hand.big_seat == after[0] != before
            i = seats.index(hand.big_seat)
            assert hand.small_seat == seats[i - 1]
            assert hand.button == (hand.small_seat if len(seats) == 2 else seats[i - 2])
            before = hand.big_seat
            while not hand.finished:
                if hand.due:
                    hand.advance()
                    continue
                options = hand.options(hand.to_act)
                assert options is not None
                stay = IGUALAR if options.call else PASAR
                top = options.max_to
                hand.play(hand.to_act, to(top) if top and rng.random() < 0.4 else stay)
            partida.close()


def test_the_blinds_go_up_and_then_double():
    """(H2.6)"""
    assert [blinds(i) for i in (0, 1, 3, 10)] == [(10, 20), (15, 30), (40, 80), (1000, 2000)]
    assert blinds(11) == (2000, 4000) and blinds(12) == (4000, 8000)
    partida = Partida(Config(2, stack=4000, pace=4), random.Random(3))
    seen = []
    for _ in range(9):
        hand = partida.deal()
        seen.append(hand.big)
        play(hand, IRSE)
        partida.close()
    assert seen == [20] * 4 + [30] * 4 + [50]


def test_a_short_blind_still_costs_the_others_the_whole_one():
    """(H2.5)"""
    hand = deal([1000, 1000, 5])
    assert hand.stacks[2] == 0 and hand.all_in(2)
    assert hand.to_act == 0 and hand.options(0) == Options(20, 40, 1000)


def test_a_blind_all_in_for_less_than_the_small_one_ends_the_betting():
    hand = deal([1000, 5])
    assert hand.to_act is None and hand.due  # nothing to match: 10 against 5
    assert hand.pot == 10 and hand.stacks == [995, 0]  # what nobody matched is back (H5.6)
    assert hand.shown == [1, 0]
    hand = deal([1000, 15])  # five more to match, not ten
    assert hand.options(0) == Options(5)


# --- moves ------------------------------------------------------------------------------------


def test_what_isnt_your_turn_or_isnt_legal():
    """(H4)"""
    hand = deal([1000] * 3)
    with pytest.raises(PokerError, match="turn"):
        hand.play(1, IGUALAR)
    with pytest.raises(PokerError, match="match"):
        hand.play(0, PASAR)
    play(hand, IGUALAR, IGUALAR, PASAR)
    with pytest.raises(PokerError, match="check"):
        hand.play(1, IRSE)  # it could check (H4.4)
    with pytest.raises(PokerError, match="nothing"):
        hand.play(1, IGUALAR)
    with pytest.raises(PokerError):
        hand.advance()


def test_how_much_a_bet_and_a_raise_take():
    """(H5.2, H5.3)"""
    hand = deal([1000] * 3)
    assert hand.options(0) == Options(20, 40, 1000)
    play(hand, to(100))  # a raise of 80
    assert hand.options(1) == Options(90, 180, 1000)
    for amount in (175, 182, 1005, 0):
        with pytest.raises(PokerError):
            hand.play(1, to(amount))
    play(hand, IGUALAR, IGUALAR)
    assert hand.options(1) == Options(0, 20, 900)  # the first bet: a big blind at least
    with pytest.raises(PokerError):
        hand.play(1, to(15))
    play(hand, to(50))
    assert hand.options(2) == Options(50, 100, 900)
    assert kinds(hand)[-1] == "apostar" and hand.events[4].kind == "igualar"


def test_a_short_all_in_doesnt_let_those_who_spoke_raise_again():
    """(H5.4)"""
    hand = deal([1000, 1000, 1000, 130])
    play(hand, IGUALAR, to(100), IGUALAR, IGUALAR)  # seat 3 limps, 0 raises, 1 and 2 call
    assert hand.to_act == 3 and hand.options(3) == Options(80, 130, 130)
    play(hand, to(130))  # 30 more: not a whole raise
    assert hand.to_act == 0 and hand.options(0) == Options(30)
    with pytest.raises(PokerError, match="raise"):
        hand.play(0, to(500))


def test_all_ins_that_add_up_to_a_raise_open_the_betting_again():
    """(H5.4)"""
    hand = deal([1000, 150, 190, 1000])
    play(hand, IGUALAR, to(100))  # seat 0 raises 80
    play(hand, to(150), to(190))  # 50 and 40 more
    assert hand.to_act == 3
    play(hand, IRSE)
    options = hand.options(0)
    assert options is not None and options.call == 90
    assert options.min_to is None  # nobody is left to answer a raise (H5.5)
    hand = deal([1000, 150, 190, 1000])
    play(hand, IGUALAR, to(100), to(150), to(190), IGUALAR)
    assert hand.options(0) == Options(90, 270, 1000)  # 90 is a whole raise of 80


def test_whoever_hasnt_spoken_may_raise_over_a_short_all_in():
    hand = deal([1000, 1000, 1000, 35])
    play(hand, to(35))
    assert hand.options(0) == Options(35, 55, 1000)  # a raise is still 20 (H5.3)


def test_what_nobody_matched_goes_back():
    """(H5.6)"""
    hand = deal([1000, 300], ["Ks Kh", "8d 9d"])
    play(hand, to(1000), IGUALAR)
    assert hand.pot == 600 and hand.stacks == [1300, 0]
    back = next(e for e in hand.events if e.kind == "devolver")
    assert (back.seat, back.amount) == (0, 700)


# --- the pot ------------------------------------------------------------------------------------


def test_side_pots():
    """(H6.1, H6.2) The short stack wins the pot it covered; the next one, the rest."""
    hand = deal([500, 100, 300], ["As Ah", "Ks Kh", "Qs Qh"])
    play(hand, to(500), IGUALAR, IGUALAR)
    assert hand.pots() == [Pot(300, (1, 2, 0)), Pot(400, (2, 0))]
    assert hand.result is not None
    assert [p.shares for p in hand.result.pots] == [{1: 300}, {2: 400}]
    assert hand.stacks == [200, 300, 400]


def test_a_folded_players_chips_stay_in_the_pots():
    hand = deal([1000, 60, 1000, 1000], ["As Ah", "Ks Kh", "Qs Qh", "Js Jh"])
    play(hand, to(60), to(200), IGUALAR, IGUALAR, IRSE)
    # 60 from each for everyone; 140 more from two, and nothing else
    assert hand.pots()[0] == Pot(240, (1, 2, 0))
    assert sum(p.amount for p in hand.pots()) == hand.pot == 60 * 4 + 140 * 2


def test_a_tie_splits_the_pot_and_the_odd_chip_goes_after_the_button():
    """(H6.3)"""
    board = "As Ks Qh Jd Tc"  # everyone plays the board
    hand = deal([1000, 1000, 1000], ["8s 8h", "9s 9h", "7s 7h"], board, big=30)
    play(hand, to(65), IGUALAR, IRSE)
    assert hand.pot == 160 and hand.to_act == 1
    play(hand, PASAR, PASAR, PASAR, PASAR, PASAR, PASAR)
    assert hand.result is not None and hand.result.pots[0].shares == {1: 80, 0: 80}
    hand = deal([1000, 1000, 1000], ["8s 8h", "9s 9h", "7s 7h"], board, big=30)
    play(hand, to(60), IRSE, IGUALAR, PASAR, PASAR, PASAR, PASAR, PASAR, PASAR)
    assert hand.result is not None and hand.result.pots[0].shares == {2: 70, 0: 65}


# --- showing -------------------------------------------------------------------------------------


def test_whoever_everyone_leaves_alone_wins_without_showing():
    """(H7.1)"""
    hand = deal([1000] * 3)
    play(hand, to(60), IRSE, IRSE)
    assert hand.result is not None and not hand.result.showdown
    assert hand.shown == [] and "mostrar" not in kinds(hand)
    assert hand.stacks == [1030, 990, 980]


def test_all_in_everyone_shows_before_the_last_cards():
    """(H7.3)"""
    hand = deal([1000, 1000], ["As Ah", "Ks Kh"])
    play(hand, to(1000), IGUALAR)
    assert kinds(hand)[-6:] == ["mostrar", "mostrar", "calle", "calle", "calle", "pozo"]
    assert hand.stacks == [2000, 0]


def test_the_last_to_bet_shows_first_and_losers_keep_theirs():
    """(H7.4)"""
    holes = ["As Ah", "Ks Kh", "Qs Qh"]  # seats 1, 2 and 0
    hand = deal([1000] * 3, holes)
    play(hand, IGUALAR, IGUALAR, PASAR, *[PASAR] * 6, PASAR, to(100), IGUALAR, IGUALAR)
    assert hand.shown == [2, 1]  # 2 bet; 0's queens lose to what is shown; 1 wins
    hand = deal([1000] * 3, holes)
    play(hand, IGUALAR, IGUALAR, PASAR, *[PASAR] * 9)
    assert hand.shown == [1]  # nobody bet: from the button on
    assert hand.stacks == [980, 1040, 980]


# --- the partida ----------------------------------------------------------------------------------


def test_the_places_of_a_partida():
    """(H9.1, H9.2)"""
    partida = Partida(Config(3), random.Random(5))
    partida.stacks[:] = [500, 100, 300]
    hand = partida.deal()
    while not hand.finished:
        if hand.due:
            hand.advance()
            continue
        # Seat 0 wins whatever comes: give it the aces
        hand.holes = {0: tuple(cards("As Ah")), 1: tuple(cards("8d 3c")), 2: tuple(cards("9d 4c"))}
        hand.deck = list(reversed(cards("Ad Ac 2s 5h 7s")))
        options = hand.options(hand.to_act)
        assert options is not None
        hand.play(hand.to_act, to(options.max_to) if options.max_to else IGUALAR)
    assert partida.close() == [1, 2]  # out together: the one with more chips finishes higher
    assert partida.places == {1: 3, 2: 2, 0: 1} and partida.winner == 0
    with pytest.raises(PokerError):
        partida.deal()


def test_stopping_places_everyone_by_their_chips():
    """(H9.3)"""
    partida = Partida(Config(4), random.Random(5))
    partida.stacks[:] = [0, 1500, 500, 2000]
    partida.places[0] = 4
    partida.stop()
    assert partida.places == {0: 4, 2: 3, 1: 2, 3: 1} and partida.winner == 3


def test_only_the_options_there_are():
    """(H1.1, H1.3, H2.6)"""
    for bad in (Config, lambda _: Config(2, stack=10), lambda _: Config(2, pace=1)):
        with pytest.raises(PokerError):
            bad(7)


def test_no_chip_is_ever_made_or_lost():
    """Whole partidas of random moves: the chips add up after every one, in fives, and the
    deck is always whole."""
    rng = random.Random(9)
    for _ in range(150):
        partida = Partida(Config(rng.randint(2, 6), rng.choice(STACKS), 4), rng)
        total = sum(partida.stacks)
        while not partida.finished:
            hand = partida.deal()
            while not hand.finished:
                assert sum(hand.stacks) + hand.pot == total
                assert hand.due == (hand.to_act is None)
                out = [c for h in hand.holes.values() for c in h]
                assert len({*out, *hand.board, *hand.deck}) == 52
                if hand.due:
                    hand.advance()
                    continue
                options = hand.options(hand.to_act)
                assert options is not None
                moves = [IRSE, IGUALAR, IGUALAR] if options.call else [PASAR]
                if options.min_to and options.max_to:
                    moves += [to(options.min_to), to(options.max_to)]
                hand.play(hand.to_act, rng.choice(moves))
            assert hand.result is not None
            assert sum(p.amount for p in hand.result.pots) == hand.pot
            assert sum(partida.stacks) == total
            assert all(s >= 0 and s % 5 == 0 for s in partida.stacks)
            partida.close()
        assert sorted(partida.places.values()) == list(range(1, partida.config.players + 1))
