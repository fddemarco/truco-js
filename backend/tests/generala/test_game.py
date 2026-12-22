"""Generala's engine (`app/generala/`). Rules cited as (G4.2) are in
docs/reglamento-generala.md."""

import random

import pytest

from app.generala.game import Config, GeneralaError, Partida
from app.generala.sheet import Box, boxes, points


class Loaded(random.Random):
    """Dice that fall as told, then as they like."""

    def __init__(self, *dice):
        super().__init__(1)
        self.next = list(dice)

    def randint(self, a, b):
        return self.next.pop(0) if self.next else super().randint(a, b)


def partida(*dice, players=2, doble=True, first=0):
    p = Partida(Config(players, doble), Loaded(*dice))
    p.deal()
    p.to_act = first
    return p


# --- what the dice are worth (G4, G5) -------------------------------------------------------


@pytest.mark.parametrize(
    ("box", "dice", "worth"),
    [
        (Box.CUATRO, [4, 4, 4, 1, 2], 12),  # (G4.1)
        (Box.UNO, [2, 3, 4, 5, 6], 0),  # (G6.3)
        (Box.ESCALERA, [5, 3, 1, 2, 4], 20),  # (G4.2)
        (Box.ESCALERA, [2, 3, 4, 5, 6], 20),
        (Box.ESCALERA, [3, 4, 5, 6, 1], 20),
        (Box.ESCALERA, [4, 5, 6, 1, 2], 0),
        (Box.ESCALERA, [1, 2, 3, 4, 4], 0),
        (Box.FULL, [2, 5, 2, 5, 2], 30),  # (G4.3)
        (Box.FULL, [2, 2, 2, 2, 2], 0),
        (Box.FULL, [2, 2, 2, 3, 4], 0),
        (Box.POKER, [6, 6, 1, 6, 6], 40),  # (G4.4)
        (Box.POKER, [6, 6, 6, 6, 6], 40),
        (Box.POKER, [6, 6, 6, 1, 1], 0),
        (Box.GENERALA, [3, 3, 3, 3, 3], 50),  # (G4.5)
        (Box.GENERALA, [3, 3, 3, 3, 1], 0),
    ],
)
def test_what_the_dice_are_worth(box, dice, worth):
    assert points(box, dice, served=False, sheet={}) == worth


def test_the_doble_needs_the_generala_written():
    """G4.6."""
    five = [2] * 5
    assert points(Box.DOBLE, five, False, {}) == 0
    assert points(Box.DOBLE, five, False, {Box.GENERALA: 0}) == 0
    assert points(Box.DOBLE, five, False, {Box.GENERALA: 50}) == 100


def test_a_served_game_is_worth_five_more():
    """G5.1: the games only, never the numbers."""
    assert points(Box.ESCALERA, [1, 2, 3, 4, 5], True, {}) == 25
    assert points(Box.FULL, [1, 1, 2, 2, 2], True, {}) == 35
    assert points(Box.POKER, [1, 2, 2, 2, 2], True, {}) == 45
    assert points(Box.DOS, [1, 2, 2, 2, 2], True, {}) == 8
    assert points(Box.FULL, [1, 1, 2, 2, 3], True, {}) == 0


# --- a turn (G3, G6) ------------------------------------------------------------------------


def test_a_turn_keeps_dice_and_rolls_the_rest():
    """G3.2, G3.3: a die set aside can be rolled later."""
    p = partida(6, 6, 1, 2, 3, 6, 4, 5, 5, 5)
    p.roll(0)
    assert p.dice == [6, 6, 1, 2, 3] and p.served
    p.roll(0, [1, 0])
    assert p.dice == [6, 6, 6, 4, 5] and p.kept == (0, 1) and not p.served
    p.roll(0, [2, 3, 4])
    assert p.dice == [5, 5, 6, 4, 5]
    with pytest.raises(GeneralaError, match="three rolls"):
        p.roll(0, [0, 1])
    assert p.worth(0)[Box.CINCO] == 15 and p.write(0, Box.CINCO) == 15
    assert p.to_act == 1 and p.dice == [] and p.rolls == 0 and p.totals == [15, 0]
    assert [e.kind for e in p.events] == ["reparto", "tirar", "tirar", "tirar", "anotar"]


def test_the_served_bonus_is_lost_by_rolling_again():
    """G5.1: made in two rolls it isn't served, even if a single die moved."""
    p = partida(1, 2, 3, 4, 5, 5)
    p.roll(0)
    assert p.worth(0)[Box.ESCALERA] == 25
    p.roll(0, [0, 1, 2, 3])
    assert p.worth(0)[Box.ESCALERA] == 20


@pytest.mark.parametrize(
    ("rolls", "keep", "error"),
    [
        (0, [0], "all five"),
        (1, [0, 1, 2, 3, 4], "leave a die"),
        (1, [5], "five dice"),
        (1, [-1], "five dice"),
    ],
)
def test_what_cant_be_kept(rolls, keep, error):
    p = partida(1, 2, 3, 4, 6)
    for _ in range(rolls):
        p.roll(0)
    with pytest.raises(GeneralaError, match=error):
        p.roll(0, keep)


def test_every_box_is_written_once_and_in_turn():
    """G6."""
    p = partida(1, 1, 2, 3, 4, 1, 1, 1, 2, 6)
    with pytest.raises(GeneralaError, match="roll the dice"):
        p.write(0, Box.UNO)
    p.roll(0)
    with pytest.raises(GeneralaError, match="not your turn"):
        p.write(1, Box.UNO)
    assert p.write(0, Box.GENERALA) == 0  # (G6.3)
    assert Box.GENERALA not in p.open(0) and Box.GENERALA in p.open(1)
    p.roll(1)
    p.write(1, Box.UNO)
    p.roll(0)
    with pytest.raises(GeneralaError, match="already written"):
        p.write(0, Box.GENERALA)


def test_without_the_option_there_is_no_doble():
    """G1.3."""
    p = partida(1, 1, 2, 3, 4, doble=False)
    assert len(p.config.boxes) == 10 and len(boxes(True)) == 11
    p.roll(0)
    assert Box.DOBLE not in p.worth(0)
    with pytest.raises(GeneralaError, match="doble"):
        p.write(0, Box.DOBLE)


# --- the end (G5.2, G7) ---------------------------------------------------------------------


@pytest.mark.parametrize("written", [{}, {Box.GENERALA: 50}])
def test_a_generala_servida_wins_at_once(written):
    """G5.2."""
    p = partida(4, 4, 4, 4, 4)
    p.sheets[0] |= written
    p.sheets[1][Box.POKER] = 90
    p.roll(0)
    assert p.finished and p.winners == [0] and p.to_act is None
    assert [e.kind for e in p.events[-3:]] == ["tirar", "servida", "resultado"]
    with pytest.raises(GeneralaError, match="over"):
        p.write(0, Box.CUATRO)


def test_a_generala_in_two_rolls_only_scores():
    p = partida(4, 4, 4, 4, 1, 4)
    p.roll(0)
    p.roll(0, [0, 1, 2, 3])
    assert not p.finished and p.worth(0)[Box.GENERALA] == 50


@pytest.mark.parametrize(("doble", "turns"), [(True, 11), (False, 10)])
def test_a_partida_ends_with_every_box_written(doble, turns):
    """G7.1, G7.2."""
    p = Partida(Config(3, doble), random.Random(5))
    p.deal()
    while not p.finished:
        p.roll(p.to_act)
        if p.finished:
            pytest.fail("this seed rolls no generala servida")
        p.write(p.to_act, p.open(p.to_act)[0])
    assert p.turn == 3 * turns and all(len(s) == turns for s in p.sheets)
    assert p.winners == [i for i, t in enumerate(p.totals) if t == max(p.totals)]
    assert p.events[-1].totals == tuple(p.totals)


def test_a_tie_is_won_by_everyone_on_top():
    """G7.3."""
    p = partida(1, 1, 2, 3, 4, players=3)
    for seat, sheet in enumerate(p.sheets):
        sheet.update({box: 5 if seat < 2 else 0 for box in p.config.boxes})
    del p.sheets[0][Box.UNO]
    p.sheets[1][Box.UNO] = 2
    assert not p.finished and p.winners == []
    p.roll(0)
    p.write(0, Box.UNO)
    assert p.finished and p.winners == [0, 1]


def test_who_starts_is_drawn():
    """G2.2."""
    firsts = set()
    for seed in range(40):
        p = Partida(Config(4), random.Random(seed))
        p.deal()
        firsts.add(p.to_act)
    assert firsts == {0, 1, 2, 3}
    with pytest.raises(GeneralaError, match="started"):
        p.deal()


def test_the_dice_are_fair():
    """Every number comes up as often, wherever the die lies."""
    p, count = partida(), [[0] * 6 for _ in range(5)]
    for _ in range(6000):
        p.rolls, p.servida = 0, None
        p.to_act = 0
        p.roll(0)
        for i, die in enumerate(p.dice):
            count[i][die - 1] += 1
    assert all(880 < n < 1120 for die in count for n in die)


@pytest.mark.parametrize("players", [1, 7])
def test_from_two_to_six_play(players):
    """G2.1."""
    with pytest.raises(ValueError, match="players"):
        Config(players)
