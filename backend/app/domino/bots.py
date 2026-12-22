"""Dominó's server bots, at three levels, each choosing from what its seat may know: its
tiles, the line, how many tiles the others hold and the numbers they showed they lack.

- `facil`: a random legal move.
- `normal`: gets rid of heavy tiles and doubles, and keeps numbers it can go on with.
- `dificil`: deals the hidden tiles in ways that fit what was seen, plays each move out to the
  end of the hand many times as `normal` would, and takes the one that scores the most.
"""

import random
from enum import StrEnum

from app.domino.game import Hand, Move, Side, settle
from app.domino.tiles import Tile, full_set

WORLDS = 30  # deals of the hidden tiles `dificil` tries
DEAL_TRIES = 20  # how often a deal that doesn't fit what was seen is tried again


class DominoLevel(StrEnum):
    FACIL = "facil"
    NORMAL = "normal"
    DIFICIL = "dificil"


def _worth(tile: Tile, end: int, other_end: int | None, rest: list[Tile]) -> float:
    """How good it is to put `tile` with its number `end` facing out: weight off the hand, a
    double gone (it fits one number only), and what `rest` can still follow with."""
    follow = sum(1 for t in rest if t.has(end) or (other_end is not None and t.has(other_end)))
    return tile.pips + (4 if tile.double else 0) + 2 * follow


def _score(hand: Hand, seat: int, move: Move) -> float:
    assert move.tile is not None
    rest = [t for t in hand.hands[seat] if t != move.tile]
    ends = hand.ends
    if ends is None:
        return _worth(move.tile, move.tile.b, move.tile.a, rest)
    joined, kept = ends if move.side == Side.IZQUIERDA else ends[::-1]
    return _worth(move.tile, move.tile.other(joined), kept, rest)


def choose(hand: Hand, seat: int, level: DominoLevel, rng: random.Random) -> Move:
    """The bot's move for `seat`, always one of `hand.legal(seat)`."""
    legal = hand.legal(seat)
    if not legal:
        raise ValueError(f"seat {seat} has no move")
    ends = hand.ends
    if ends is not None and ends[0] == ends[1]:
        legal = [m for m in legal if m.side != Side.IZQUIERDA]  # both ends are the same move
    if len(legal) == 1:
        return legal[0]
    if level == DominoLevel.FACIL:
        return rng.choice(legal)
    if level == DominoLevel.NORMAL:
        scores = [_score(hand, seat, m) for m in legal]
        best = max(scores)
        return rng.choice([m for m, s in zip(legal, scores, strict=True) if s == best])
    totals = [0.0] * len(legal)
    for _ in range(WORLDS):
        hands, pozo = deal_hidden(hand, seat, rng)
        for i, move in enumerate(legal):
            totals[i] += _play_out(hand, seat, move, [list(h) for h in hands], list(pozo), rng)
    return legal[totals.index(max(totals))]


def deal_hidden(hand: Hand, seat: int, rng: random.Random) -> tuple[list[list[Tile]], list[Tile]]:
    """The tiles `seat` can't see, dealt at random to the others and the pozo so that nobody
    gets a number they showed they lack (after `DEAL_TRIES`, however they fall)."""
    line = {(min(t), max(t)) for t in hand.line}
    mine = hand.hands[seat]
    hidden = [t for t in full_set() if t not in line and t not in mine]
    others = [s for s in range(hand.config.players) if s != seat]
    # The seats that lack the most choose first: they have the fewest tiles to take.
    others.sort(key=lambda s: -len(hand.lacks[s]))
    hands: list[list[Tile]] = [[] for _ in range(hand.config.players)]
    hands[seat] = list(mine)
    for attempt in range(DEAL_TRIES):
        rng.shuffle(hidden)
        left = list(hidden)
        for s in others:
            need, lacks = len(hand.hands[s]), hand.lacks[s]
            strict = attempt < DEAL_TRIES - 1
            fit = [t for t in left if not strict or not (t.a in lacks or t.b in lacks)][:need]
            if len(fit) < need:
                break
            hands[s] = fit
            left = [t for t in left if t not in fit]
        else:
            return hands, left
    raise AssertionError("the last try takes any tile")


def _play_out(
    hand: Hand,
    seat: int,
    move: Move,
    hands: list[list[Tile]],
    pozo: list[Tile],
    rng: random.Random,
) -> float:
    """What `seat`'s team gains over its rivals if it makes `move` and everyone then plays
    like `normal`, with these tiles in the hands and the pozo."""
    config = hand.config
    n, reserve = config.players, config.reserve
    assert move.tile is not None
    hands[seat].remove(move.tile)
    ends = hand.ends
    if ends is None:
        left, right = move.tile
    elif move.side == Side.IZQUIERDA:
        left, right = move.tile.other(ends[0]), ends[1]
    else:
        left, right = ends[0], move.tile.other(ends[1])
    out = None if hands[seat] else seat
    turn, passes = seat, 0
    while out is None and passes < n:
        turn = (turn + 1) % n
        mine = hands[turn]
        playable = [t for t in mine if left in t or right in t]
        while not playable and len(pozo) > reserve:
            drawn = pozo.pop()
            mine.append(drawn)
            if left in drawn or right in drawn:
                playable = [drawn]
        if not playable:
            passes += 1
            continue
        passes = 0
        # `normal`'s taste, in short: heavy tiles and doubles first, with some luck.
        t = max(playable, key=lambda t: t.a + t.b + (4 if t.a == t.b else 0) + 5 * rng.random())
        mine.remove(t)
        if right in t and (left not in t or rng.random() < 0.5):
            right = t.other(right)
        else:
            left = t.other(left)
        if not mine:
            out = turn
    winner, points = settle(config, hands, out)
    if winner is None:
        return 0
    return points if winner == config.team_of(seat) else -points
