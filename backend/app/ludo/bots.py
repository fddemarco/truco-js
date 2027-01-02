"""Ludo's server bots, at three levels. Nothing is hidden, so they differ in what they look at:

- `easy`: moves any token that can, though it seldom passes up eating one.
- `normal`: the usual order of a person in a hurry: eat, get home, come out, and else run with
  the token that is ahead.
- `hard`: weighs the board each move leaves: how far everyone is, which tokens the next
  rolls could eat, and which rivals it could.
"""

import random
from enum import StrEnum

from app.ludo.board import GOAL, HOME, LAST, SAFE, START, TRACK, square
from app.ludo.game import Match


class LudoLevel(StrEnum):
    EASY = "easy"
    NORMAL = "normal"
    HARD = "hard"


# The best of a grid tried against `normal`: 57 matches won in 100, and 35 at a table of four.
OUT = 25  # what being out of the home is worth, in squares: a six takes its time to come
RISK = 0.45  # how much of a token that may be eaten counts as lost
CHASE = 0.35  # the same for a rival's that may be eaten: they move first
LEAD = 0.3  # how much more the squares ahead count: one token well ahead beats two halfway
FAR = 1 / 36  # the chance of being eaten from more than a roll away


def choose(match: Match, level: LudoLevel, rng: random.Random) -> int:
    """The token a bot moves, of whoever's turn it is, with the die on the table."""
    moves = match.moves()
    if len(set(moves.values())) == 1:
        return next(iter(moves))
    if level == LudoLevel.EASY:
        eating = [t for t, end in moves.items() if match.eaten(_seat(match), end)]
        return rng.choice(eating if eating and rng.random() < 0.7 else list(moves))
    weigh = _in_a_hurry if level == LudoLevel.NORMAL else _weighed
    return max(moves, key=lambda token: weigh(match, token, moves[token]))


def _seat(match: Match) -> int:
    assert match.to_act is not None
    return match.to_act


def _in_a_hurry(match: Match, token: int, end: int) -> tuple[bool, bool, bool, int]:
    seat = _seat(match)
    return (bool(match.eaten(seat, end)), end == GOAL, end == START, end)


def _weighed(match: Match, token: int, end: int) -> float:
    """The board after moving `token` to `end`, for the seat that moves."""
    seat = _seat(match)
    tokens = [list(steps) for steps in match.tokens]
    for rival, i in match.eaten(seat, end):
        tokens[rival][i] = HOME
    tokens[seat][token] = end
    arms = [match.config.arm(s) for s in range(match.config.players)]
    blockades = match.config.blockades
    others = [s for s in range(len(tokens)) if s != seat]
    mine = _standing(tokens[seat]) - RISK * sum(
        _worth(step) * _danger(tokens, arms, seat, step, others, blockades) for step in tokens[seat]
    )
    # Against several, what one of them loses is only partly this seat's gain.
    theirs = sum(
        _standing(tokens[s])
        - CHASE
        * sum(
            _worth(step) * _danger(tokens, arms, s, step, [seat], blockades) for step in tokens[s]
        )
        for s in others
    )
    return mine - theirs / len(others)


def _worth(step: int) -> float:
    """What a token on a step loses if it goes back to its home."""
    return OUT + step + LEAD * step**2 / GOAL if step else 0


def _standing(steps: list[int]) -> float:
    return sum(_worth(step) for step in steps)


def _danger(
    tokens: list[list[int]],
    arms: list[int],
    seat: int,
    step: int,
    hunters: list[int],
    blockades: bool,
) -> float:
    """The chance that a token of `seat` on `step` is eaten in each hunter's next turn."""
    here = square(arms[seat], step)
    if here is None or here in SAFE or (blockades and tokens[seat].count(step) > 1):
        return 0
    safe = 1.0
    for hunter in hunters:
        # What rolls bring one of its tokens here: at once, or after a six.
        rolls: set[int] = set()
        for from_step in set(tokens[hunter]):
            away = (here - (square(arms[hunter], max(from_step, START)) or 0)) % TRACK
            if from_step > LAST or max(from_step, START) + away > LAST:
                continue
            rolls.add(away + 6 if from_step == HOME else away)  # out with a six first
        chance = sum(1 / 6 if 1 <= n <= 6 else FAR if 7 <= n <= 12 else 0 for n in rolls)
        safe *= 1 - min(chance, 1)
    return 1 - safe
