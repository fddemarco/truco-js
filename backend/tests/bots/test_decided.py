"""No server bot bets on a hand it has lost nor folds one it has won (`app/bots/decided.py`)."""

import random

import pytest

from app.bots.decided import is_envido_won, is_lost, is_won
from app.bots.settings import PRESETS, BotSettings, Policy
from app.bots.strategy import choose_action
from app.truco.cards import Card, Suit, shuffled_deck
from app.truco.config import GameConfig, RuleMode
from app.truco.hand import TRUCO_ACTIONS, Action, ActionKind, Contest
from app.truco.table import order_from, team_of

K = ActionKind
rng = random.Random(0)
ALWAYS = BotSettings(
    envido_sing=Policy.NEVER,
    truco_sing=Policy.ALWAYS,
    truco_accept=Policy.ALWAYS,
    truco_raise_threshold=1,
)
NEVER = BotSettings(
    envido_sing=Policy.NEVER,
    envido_accept=Policy.NEVER,
    truco_sing=Policy.NEVER,
    truco_accept=Policy.NEVER,
)


def cards(text: str) -> list[Card]:
    """ "1e 3c" is the 1 of swords and the 3 of cups."""
    suits = {"e": Suit.SWORD, "b": Suit.CLUB, "o": Suit.COIN, "c": Suit.CUP}
    return [Card(int(t[:-1]), suits[t[-1]]) for t in text.split()]


def duel(mine: str, theirs: str, moves: str = "", scores=(0, 0), config=None) -> Contest:
    """Seat 0, hand, against seat 1, with these cards played."""
    hands = {0: cards(mine), 1: cards(theirs)}
    h = Contest([0, 1], hands, pica_pica=False, scores=scores, config=config)
    for card in cards(moves):
        h.apply(Action.play(card))
    return h


def deal(players: int, game: random.Random, config: GameConfig | None = None) -> Contest:
    deck = shuffled_deck(game)
    order = order_from(0, players) if players > 2 else [0, 1]
    hands = {s: deck[3 * i : 3 * i + 3] for i, s in enumerate(order)}
    return Contest(order, hands, pica_pica=False, config=config)


# --- a hand that is lost -----------------------------------------------------------------

LOST = ("3c 4o 6b", "5c 5o 1e", "3c 5c 4o 5o 1e")  # one round each, and the ancho leads the third


@pytest.mark.parametrize("mode", RuleMode)
def test_a_lost_hand_is_not_raised(mode):
    h = duel(*LOST, config=GameConfig(mode=mode))
    assert is_lost(h, 0)
    assert choose_action(h, ALWAYS, rng, 0) == Action.play(cards("6b")[0])


def test_a_bluff_stays_while_the_rival_cannot_tell():
    h = duel("3c 4o 6b", "5c 5o 2o", "3c 5c 4o 5o 2o")
    assert not is_lost(h, 0)
    assert choose_action(h, ALWAYS, rng) == Action(K.TRUCO)


def test_a_truco_in_a_lost_hand_is_not_paid():
    h = duel("3c 4o 6b", "5c 5o 1e", "3c 5c 4o 5o", config=GameConfig(mode=RuleMode.INTERACTIVE))
    h.apply(Action.play(cards("1e")[0]), 1)
    h.apply(Action(K.TRUCO), 1)
    assert choose_action(h, ALWAYS, rng, 0) == Action(K.NO_QUIERO)


def test_unless_the_no_quiero_ends_the_match():
    interactive = GameConfig(mode=RuleMode.INTERACTIVE)
    h = duel("3c 4o 6b", "5c 5o 1e", "3c 5c 4o 5o", scores=(20, 29), config=interactive)
    h.apply(Action.play(cards("1e")[0]), 1)
    h.apply(Action(K.TRUCO), 1)
    assert choose_action(h, ALWAYS, rng, 0) == Action(K.QUIERO)


def test_a_partner_still_to_play_may_hold_the_card():
    # The rivals took the first and seat 1 leads the second with the 7 de coin.
    hands = {
        0: cards("4c 4b 5c"),
        1: cards("3o 7o 6b"),
        2: cards("4o 6o 6c"),
        3: cards("5o 12o 10c"),
    }
    h = Contest(order_from(0, 4), hands, pica_pica=False)
    for card in cards("4c 3o 4o 5o 7o"):
        h.apply(Action.play(card))
    assert not is_lost(h, 2)  # nobody has seen the anchos nor the 7 of swords
    h.apply(Action.play(cards("6o")[0]))
    h.apply(Action.play(cards("12o")[0]))
    assert not is_lost(h, 0)
    # Once its last card is down, everybody can tell.
    h.apply(Action.play(cards("4b")[0]))
    assert h.finished and h.winner == 1


@pytest.mark.parametrize("players", [2, 4, 6])
def test_nobody_ever_wins_a_hand_that_is_lost(players):
    found = 0
    for seed in range(200):
        game = random.Random(seed)
        h = deal(players, game)
        losers = set()
        while not h.finished:
            losers |= {team_of(s) for s in h.active if is_lost(h, s)}
            h.apply(Action.play(game.choice(h.hands[h.turn])))
        found += len(losers)
        assert h.winner not in losers
    assert found


# --- a hand that is won ------------------------------------------------------------------


def truco_from_the_rival(mine: str, theirs: str, moves: str) -> Contest:
    """The rival, in turn, sings truco."""
    h = duel(mine, theirs, moves)
    assert h.turn == 1
    h.apply(Action(K.TRUCO))
    return h


@pytest.mark.parametrize(
    ("mine", "theirs", "moves", "won"),
    [
        ("4o 1e 6b", "3c 5c 4c", "4o 3c", False),  # two rounds to win, and one ancho
        ("4o 1e 1b", "3c 5c 4c", "4o 3c", True),  # both anchos
        ("3c 4o 1e", "5c 5o 6b", "3c 5c 4o 5o", True),  # a round each, and the ancho
    ],
)
def test_a_truco_that_is_won_is_paid(mine, theirs, moves, won):
    h = truco_from_the_rival(mine, theirs, moves)
    assert is_won(h, 0) == won
    assert choose_action(h, NEVER, rng) == Action(K.QUIERO if won else K.NO_QUIERO)


def test_each_card_beats_me_in_one_round_only():
    # The first is mine: the ancho of swords beats the de club or the 7, not both.
    assert is_won(duel("3c 1b 7e", "4c 5c 6b", "3c 4c"), 0)
    # The first was theirs: it is enough to beat one.
    assert not is_won(duel("4c 1b 7e", "3c 5c 6b", "4c 3c"), 0)


def test_the_card_on_the_table_counts():
    # Mine is down, and no card left beats it: the rival sings before playing its last.
    h = duel("3c 4o 1e", "5c 6o 6b", "3c 5c", config=GameConfig(mode=RuleMode.INTERACTIVE))
    h.apply(Action.play(cards("1e")[0]), 0)
    h.apply(Action(K.TRUCO), 1)
    assert is_won(h, 0)
    assert choose_action(h, NEVER, rng, 0) == Action(K.QUIERO)


# --- an envido that is won ---------------------------------------------------------------


def test_33_as_hand_is_never_refused():
    h = duel("7c 6c 4o", "5c 5o 6b", "4o")
    h.apply(Action(K.ENVIDO))
    assert is_envido_won(h, 0)
    assert choose_action(h, NEVER, rng) == Action(K.QUIERO)


def test_33_as_last_can_be_tied_by_the_hand():
    h = duel("5c 5o 6b", "7c 6c 4o")
    h.apply(Action(K.ENVIDO))
    assert not is_envido_won(h, 1)
    assert choose_action(h, NEVER, rng) == Action(K.NO_QUIERO)


# --- every preset ------------------------------------------------------------------------


@pytest.mark.parametrize("mode", RuleMode)
@pytest.mark.parametrize("players", [2, 6])
def test_no_bot_plays_nonsense(players, mode):
    """Asked in the middle of hands where everybody sings at random."""
    game = random.Random(4)
    bots = [p.settings for p in PRESETS] + [ALWAYS, NEVER]
    ends = {K.DECK, K.TEAM_FOLD, K.NO_QUIERO}
    lost = won = 0
    for _ in range(250):
        h = deal(players, game, GameConfig(mode=mode))
        while not h.finished:
            seat = h.to_act
            assert seat is not None
            pending = h.pending_call()
            truco = pending is not None and pending.family == "truco"
            if is_lost(h, seat):
                lost += 1
                assert all(choose_action(h, b, game).kind not in TRUCO_ACTIONS for b in bots)
            if truco and team_of(pending.chanter) != team_of(seat) and is_won(h, seat):
                won += 1
                assert all(choose_action(h, b, game).kind != K.NO_QUIERO for b in bots)
            if pending is not None:
                h.apply(Action(K.QUIERO), seat)
                continue
            legal = [a for a in h.legal_actions(seat) if a.kind not in ends]
            sings = [a for a in legal if a.kind in TRUCO_ACTIONS]
            plays = [a for a in legal if a.kind == K.PLAY]
            h.apply(game.choice(sings if sings and game.random() < 0.3 else plays or legal), seat)
    assert lost
    assert won
