"""Ludo's server bots, at three levels. Nothing is hidden, so they differ in what they look at:

- `facil`: moves any token that can, though it seldom passes up eating one.
- `normal`: the usual order of a person in a hurry: eat, get home, come out, and else run with
  the token that is ahead.
- `dificil`: weighs the board each move leaves: how far everyone is, which tokens the next
  rolls could eat, and which rivals it could.
"""

import random
from enum import StrEnum

from app.ludo.board import CASA, LAST, META, SAFE, SALIDA, TRACK, square
from app.ludo.game import Partida


class LudoLevel(StrEnum):
    FACIL = "facil"
    NORMAL = "normal"
    DIFICIL = "dificil"


# The best of a grid tried against `normal`: 57 partidas won in 100, and 35 at a table of four.
OUT = 25  # what being out of the casa is worth, in squares: a six takes its time to come
RISK = 0.45  # how much of a token that may be eaten counts as lost
CHASE = 0.35  # the same for a rival's that may be eaten: they move first
LEAD = 0.3  # how much more the squares ahead count: one token well ahead beats two halfway
FAR = 1 / 36  # the chance of being eaten from more than a roll away


def choose(partida: Partida, level: LudoLevel, rng: random.Random) -> int:
    """The token a bot moves, of whoever's turn it is, with the die on the table."""
    moves = partida.moves()
    if len(set(moves.values())) == 1:
        return next(iter(moves))
    if level == LudoLevel.FACIL:
        eating = [t for t, end in moves.items() if partida.eaten(_seat(partida), end)]
        return rng.choice(eating if eating and rng.random() < 0.7 else list(moves))
    weigh = _in_a_hurry if level == LudoLevel.NORMAL else _weighed
    return max(moves, key=lambda token: weigh(partida, token, moves[token]))


def _seat(partida: Partida) -> int:
    assert partida.to_act is not None
    return partida.to_act


def _in_a_hurry(partida: Partida, token: int, end: int) -> tuple[bool, bool, bool, int]:
    seat = _seat(partida)
    return (bool(partida.eaten(seat, end)), end == META, end == SALIDA, end)


def _weighed(partida: Partida, token: int, end: int) -> float:
    """The board after moving `token` to `end`, for the seat that moves."""
    seat = _seat(partida)
    tokens = [list(steps) for steps in partida.tokens]
    for rival, i in partida.eaten(seat, end):
        tokens[rival][i] = CASA
    tokens[seat][token] = end
    arms = [partida.config.arm(s) for s in range(partida.config.players)]
    barreras = partida.config.barreras
    others = [s for s in range(len(tokens)) if s != seat]
    mine = _standing(tokens[seat]) - RISK * sum(
        _worth(step) * _danger(tokens, arms, seat, step, others, barreras)
        for step in tokens[seat]
    )
    # Against several, what one of them loses is only partly this seat's gain.
    theirs = sum(
        _standing(tokens[s])
        - CHASE
        * sum(_worth(step) * _danger(tokens, arms, s, step, [seat], barreras) for step in tokens[s])
        for s in others
    )
    return mine - theirs / len(others)


def _worth(step: int) -> float:
    """What a token on a step loses if it goes back to its casa."""
    return OUT + step + LEAD * step**2 / META if step else 0


def _standing(steps: list[int]) -> float:
    return sum(_worth(step) for step in steps)


def _danger(
    tokens: list[list[int]],
    arms: list[int],
    seat: int,
    step: int,
    hunters: list[int],
    barreras: bool,
) -> float:
    """The chance that a token of `seat` on `step` is eaten in each hunter's next turn."""
    here = square(arms[seat], step)
    if here is None or here in SAFE or (barreras and tokens[seat].count(step) > 1):
        return 0
    safe = 1.0
    for hunter in hunters:
        # What rolls bring one of its tokens here: at once, or after a six.
        rolls: set[int] = set()
        for from_step in set(tokens[hunter]):
            away = (here - (square(arms[hunter], max(from_step, SALIDA)) or 0)) % TRACK
            if from_step > LAST or max(from_step, SALIDA) + away > LAST:
                continue
            rolls.add(away + 6 if from_step == CASA else away)  # out with a six first
        chance = sum(1 / 6 if 1 <= n <= 6 else FAR if 7 <= n <= 12 else 0 for n in rolls)
        safe *= 1 - min(chance, 1)
    return 1 - safe
