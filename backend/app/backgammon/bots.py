"""Backgammon's server bots, at three levels. There is nothing hidden, so they differ in how
well they see what a board is worth:

- `easy`: someone's first games. Half of its turns it just hits and runs, with no care for the
  checkers it leaves alone; the other half it plays as `normal` does.
- `normal`: as people play at home: makes points, covers its checkers and counts the race.
- `hard`: the network that learned by playing against itself (`evaluate.py`), looking at
  every roll the rival may answer with. It also knows what a gammon and the cube are worth at
  the match's score.

Rules cited as (B8.2) are in `docs/rulebook-backgammon.md`.
"""

import random
from collections.abc import Callable
from enum import StrEnum
from functools import partial

from app.backgammon.board import (
    BAR,
    CHECKERS,
    HOME,
    OFF,
    POINTS,
    SIDES,
    Move,
    Position,
    Side,
    highest,
    pips,
    plays,
    to_play,
)
from app.backgammon.evaluate import Chances, Stakes, judge, mean, think
from app.backgammon.game import Match, Phase


class BackgammonLevel(StrEnum):
    EASY = "easy"
    NORMAL = "normal"
    HARD = "hard"


EASY_CARE = 0.5  # how many of its turns easy thinks about
# The hard bot looks a roll ahead only at the few boards it already likes the most.
CANDIDATES = 4
CLOSE = 0.04  # how much less (of the match's chances) one may seem worth and still be looked at
ROLLS = [(a, b, 1 if a == b else 2) for a in range(1, SIDES + 1) for b in range(1, a + 1)]


def choose_moves(
    match: Match, seat: int, level: BackgammonLevel, rng: random.Random
) -> tuple[Move, ...]:
    """The bot's whole turn, once it has rolled something it can play."""
    single_game = match.single_game
    assert single_game is not None
    found = single_game.ways(seat)
    if len(found) == 1:
        return next(iter(found.values()))
    if level == BackgammonLevel.HARD:
        return found[_best(list(found), stakes(match, seat))]
    careful = level == BackgammonLevel.NORMAL or rng.random() < EASY_CARE
    worth: Callable[[Position], float] = partial(by_eye, careful=careful)
    top = max(map(worth, found))
    return found[rng.choice([board for board in found if worth(board) == top])]


def stakes(match: Match, seat: int) -> Stakes:
    cube = match.single_game.cube if match.single_game else 1
    return Stakes(match.missing(seat), match.missing(1 - seat), cube)


# --- hard --------------------------------------------------------------------------------


def _best(boards: list[Position], at_stake: Stakes) -> Position:
    """The board that leaves the best chance of winning the match."""
    seen = {board: at_stake.worth(judge(board.turned()).turned()) for board in boards}
    order = sorted(boards, key=lambda board: seen[board], reverse=True)
    top = seen[order[0]]
    close = [board for board in order[:CANDIDATES] if seen[board] >= top - CLOSE]
    if len(close) == 1 or order[0].mine[OFF] == CHECKERS:
        return order[0]
    return max(close, key=lambda board: at_stake.worth(ahead(board, at_stake)))


def ahead(board: Position, at_stake: Stakes) -> Chances:
    """How the game ends for who has just left this board, by every roll the rival may
    answer with, each played as well as the network knows."""
    rival, theirs = board.turned(), at_stake.turned()
    answers = []
    for a, b, times in ROLLS:
        found = plays(rival, to_play((a, b))) or {rival: ()}
        chances = (judge(after.turned()) for after in found)
        answers.append((max(chances, key=lambda c: -theirs.turned().worth(c)), times))
    return mean(answers)


# --- easy and normal -----------------------------------------------------------------------


def by_eye(board: Position, careful: bool) -> float:
    """What a board looks worth to who has just left it."""
    mine, theirs = board
    ahead = pips(theirs) - pips(mine)
    score = ahead / 10 + 2 * mine[OFF] + theirs[BAR] * (2 if careful else 4)
    if not careful:
        return score
    met = highest(mine) + highest(theirs) > BAR  # the two sides still have to pass each other
    if not met:
        return score
    for point in range(1, POINTS + 1):
        if mine[point] == 1:
            score -= _danger(point, theirs)
        elif mine[point] >= 2:
            score += 1.6 if point <= HOME else 0.9 if point <= HOME + 3 else 0.3
            score -= 0.35 * max(0, mine[point] - 3)
    return score


def _danger(point: int, theirs: Side) -> float:
    """How much a checker alone on `point` may lose: the rival's shots, and the way it has come."""
    behind = [d for p in range(BAR, BAR - point, -1) if theirs[p] and (d := p - (BAR - point)) > 0]
    shots = sum(2.0 if d <= SIDES else 0.7 if d <= 2 * SIDES else 0.1 for d in behind)
    return min(shots, 4) * (0.3 + (BAR - point) / BAR)


# --- the cube -------------------------------------------------------------------------------

# A player who takes a double also gets the cube, so they can take with a little less than the
# game alone says; and a double is worth offering a little before the rival has to refuse.
CUBE_OWNED = 0.03
WINDOW = 0.08


def wants_double(match: Match, seat: int, level: BackgammonLevel) -> bool:
    """Whether the bot offers the cube before rolling (B8.2). `easy` never does."""
    if level == BackgammonLevel.EASY or not match.may_double(seat):
        return False
    single_game = match.single_game
    assert single_game is not None
    chances = _chances(single_game.position(seat), level)
    now = stakes(match, seat)
    doubled = Stakes(now.mine, now.theirs, 2 * now.cube)
    refused = now.won()
    taken, single = doubled.worth(chances), now.worth(chances)
    # Too good to double: playing on for the gammon wins more than their refusal.
    return single < refused and taken > single and taken >= refused - WINDOW


def takes(match: Match, seat: int, level: BackgammonLevel) -> bool:
    """Whether the bot plays on for the double it is offered (B8.3). `easy` always does."""
    single_game = match.single_game
    assert single_game is not None and single_game.phase == Phase.ANSWER
    if level == BackgammonLevel.EASY:
        return True
    chances = _chances(single_game.position(1 - seat), level).turned()
    now = stakes(match, seat)
    return Stakes(now.mine, now.theirs, 2 * now.cube).worth(chances) + CUBE_OWNED >= now.lost()


def _chances(at: Position, level: BackgammonLevel) -> Chances:
    """Of the player about to roll. `normal` only counts the race, as people do."""
    if level == BackgammonLevel.HARD:
        return think(at)
    left = pips(at.mine)
    lead = (pips(at.theirs) - left + 4) / max(left, 1)
    return Chances(min(max(0.5 + 2.2 * lead, 0.02), 0.98), 0, 0, 0, 0)
