# /// script
# requires-python = ">=3.12"
# dependencies = ["numba>=0.61", "numpy>=2"]
# ///
"""Teach backgammon to the `dificil` bot, and write what it learned to
`backend/app/backgammon/network.py`.

    uv run tools/backgammon/train.py [--games 600000] [--hidden 80] [--seed 1]

As TD-Gammon did (Tesauro, 1995): a small neural network plays both sides, always the move whose
board it likes the most, and after each turn what it thought of the board before is moved toward
what it thinks of the one after, or toward the result on the last. It starts knowing nothing but
the rules. It takes about twenty minutes on four cores.

The network sees a board as the player about to roll does (`encode`, the same as
`app/backgammon/evaluate.py`: change them together) and answers five chances: winning, winning a
gammon, winning a backgammon, losing a gammon and losing a backgammon. The moves are written
here again because numba can't compile the engine's; `--check` plays both and compares.
"""

import argparse
import base64
import sys
import time
from pathlib import Path

import numpy as np
from numba import njit, prange

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "backend" / "app" / "backgammon" / "network.py"

PER_POINT = 4
INPUTS = 2 * (24 * PER_POINT + 2)
OUTPUTS = 5
MAX_PLAYS = 3000
BAR = 25
SCALE = 1000  # weights are kept as whole thousandths

# A board is 52 small numbers: the mover's side and the rival's, each by its own points.


@njit(cache=True)
def encode(board, active, values):
    """The inputs that aren't zero, for the player about to roll (the board's first side)."""
    n = 0
    for s in range(2):
        base = s * (24 * PER_POINT + 2)
        side = board[s * 26 : s * 26 + 26]
        for p in range(1, 25):
            c = side[p]
            for k in range(min(c, 3)):
                if k + 1 == c or k < 2:
                    active[n], values[n] = base + (p - 1) * PER_POINT + k, 1.0
                    n += 1
            if c > 3:
                active[n], values[n] = base + (p - 1) * PER_POINT + 2, 1.0
                active[n + 1], values[n + 1] = base + (p - 1) * PER_POINT + 3, (c - 3) / 2
                n += 2
        if side[BAR]:
            active[n], values[n] = base + 24 * PER_POINT, side[BAR] / 2
            n += 1
        if side[0]:
            active[n], values[n] = base + 24 * PER_POINT + 1, side[0] / 15
            n += 1
    return n


@njit(cache=True, fastmath=True)
def think(net, board, active, values, hidden, out):
    w, bias, v, last = net
    n = encode(board, active, values)
    hidden[:] = bias
    for i in range(n):
        row, x = w[active[i]], values[i]
        for h in range(hidden.size):
            hidden[h] += row[h] * x
    for h in range(hidden.size):
        hidden[h] = 1 / (1 + np.exp(-hidden[h]))
    for o in range(OUTPUTS):
        total = last[o]
        for h in range(hidden.size):
            total += v[o, h] * hidden[h]
        out[o] = 1 / (1 + np.exp(-total))
    return n


@njit(cache=True)
def worth(out):
    """The points a partida brings on average, from its five chances."""
    return 2 * out[0] - 1 + out[1] + out[2] - out[3] - out[4]


@njit(cache=True)
def can_move(board, start, die):
    if not board[start] or (board[BAR] and start != BAR):
        return False
    end = start - die
    if end > 0:
        return board[26 + BAR - end] < 2
    for p in range(BAR, 6, -1):
        if board[p]:
            return False
    if end == 0:
        return True
    for p in range(6, start, -1):  # noqa: SIM110 (numba compiles no generators)
        if board[p]:
            return False
    return True


@njit(cache=True)
def move(board, start, die, out):
    out[:] = board
    end = max(0, start - die)
    out[start] -= 1
    out[end] += 1
    if end and out[26 + BAR - end] == 1:
        out[26 + BAR - end] = 0
        out[26 + BAR] += 1


@njit(cache=True)
def spread(boards, first, last, die, limit):
    """Every board one die makes of `boards[first:last]`, without repeats, after `last`."""
    n = last
    for b in range(first, last):
        for start in range(BAR, 0, -1):
            if n >= limit or not can_move(boards[b], start, die):
                continue
            move(boards[b], start, die, boards[n])
            new = True
            for k in range(n - 1, last - 1, -1):
                same = True
                for i in range(52):
                    if boards[k, i] != boards[n, i]:
                        same = False
                        break
                if same:
                    new = False
                    break
            if new:
                n += 1
    return n


@njit(cache=True)
def plays(board, a, b, boards):
    """Every board a roll can leave: `boards[first:last]` (none: the turn is passed)."""
    boards[0] = board
    if a == b:
        first, last = 0, 1
        for _ in range(4):
            n = spread(boards, first, last, a, MAX_PLAYS)
            if n == last:
                break
            first, last = last, n
        return (first, last) if first else (0, 0)
    high, low = max(a, b), min(a, b)
    one = spread(boards, 0, 1, high, MAX_PLAYS)
    two = spread(boards, 1, one, low, MAX_PLAYS)
    other = spread(boards, 0, 1, low, MAX_PLAYS) if two == one else 0
    if two > one:
        # The same dice the other way round, kept after these (a few boards repeat).
        base = boards[two:]
        base[0] = board
        lows = spread(base, 0, 1, low, MAX_PLAYS - two)
        both = spread(base, 1, lows, high, MAX_PLAYS - two)
        for k in range(lows, both):
            boards[two] = base[k]
            two += 1
        return one, two
    if one > 1:
        # Only one of the two after the higher die: the other order may still play both.
        base = boards[one:]
        base[0] = board
        lows = spread(base, 0, 1, low, MAX_PLAYS - one)
        both = spread(base, 1, lows, high, MAX_PLAYS - one)
        return (one + lows, one + both) if both > lows else (1, one)
    lows = spread(boards, 0, 1, low, MAX_PLAYS)
    both = spread(boards, 1, lows, high, MAX_PLAYS)
    if both > lows:
        return lows, both
    return (1, lows) if other > 1 else (0, 0)


@njit(cache=True)
def turned(board, out):
    out[:26] = board[26:]
    out[26:] = board[:26]


@njit(cache=True)
def result(board, out):
    """The five chances once the board's *second* side has borne everything off."""
    out[:] = 0
    if board[0]:
        return
    out[3] = 1
    behind = board[BAR]
    for p in range(19, 25):
        behind += board[p]
    if behind:
        out[4] = 1


@njit(cache=True, fastmath=True)
def learn(net, active, values, n, hidden, out, target, rate):
    w, bias, v, last = net
    back = np.zeros(hidden.size)
    for o in range(OUTPUTS):
        d = target[o] - out[o]  # the cross-entropy's slope
        for h in range(hidden.size):
            back[h] += d * v[o, h]
        for h in range(hidden.size):
            v[o, h] += rate * d * hidden[h]
        last[o] += rate * d
    for h in range(hidden.size):
        back[h] *= rate * hidden[h] * (1 - hidden[h])
        bias[h] += back[h]
    for i in range(n):
        row, x = w[active[i]], values[i]
        for h in range(hidden.size):
            row[h] += back[h] * x


@njit(cache=True)
def start_board():
    board = np.zeros(52, np.int8)
    for s in (0, 26):
        board[s + 24], board[s + 13], board[s + 8], board[s + 6] = 2, 5, 3, 5
    return board


@njit(cache=True)
def best(net, boards, first, last, flip, active, values, hidden, out):
    """The board to leave: the one the rival likes the least."""
    top, chosen = 1e9, first
    for k in range(first, last):
        turned(boards[k], flip)
        if boards[k][0] == 15:
            result(flip, out)
        else:
            think(net, flip, active, values, hidden, out)
        score = worth(out)
        if score < top:
            top, chosen = score, k
    return chosen


@njit(cache=True, parallel=True)
def train(net, games, rate, seed):
    threads = 4
    lengths = np.zeros(threads)
    for t in prange(threads):
        np.random.seed(seed * 1000 + t)
        size = net[1].size
        boards = np.zeros((MAX_PLAYS + 50, 52), np.int8)
        flip = np.zeros(52, np.int8)
        active, values = np.zeros(80, np.int64), np.zeros(80)
        a2, v2 = np.zeros(80, np.int64), np.zeros(80)
        hidden, out = np.zeros(size), np.zeros(OUTPUTS)
        h2, o2, target = np.zeros(size), np.zeros(OUTPUTS), np.zeros(OUTPUTS)
        for _ in range(games // threads):
            board = start_board()
            opening = True
            while True:
                a, b = np.random.randint(1, 7), np.random.randint(1, 7)
                while opening and a == b:
                    a, b = np.random.randint(1, 7), np.random.randint(1, 7)
                opening = False
                first, last = plays(board, a, b, boards)
                after = board.copy()
                if last > first:
                    after[:] = boards[best(net, boards, first, last, flip, a2, v2, h2, o2)]
                turned(after, flip)
                over = after[0] == 15
                if over:
                    result(flip, o2)
                else:
                    think(net, flip, a2, v2, h2, o2)
                # What the rival expects of the new board, seen from this side.
                target[0], target[1], target[2] = 1 - o2[0], o2[3], o2[4]
                target[3], target[4] = o2[1], o2[2]
                n = think(net, board, active, values, hidden, out)
                learn(net, active, values, n, hidden, out, target, rate)
                lengths[t] += 1
                if over:
                    break
                board[:] = flip
    return lengths.sum() / games


@njit(cache=True, parallel=True)
def duel(net, rival, games, seed):
    """The points a partida `net` wins from `rival` on average."""
    totals = np.zeros(games)
    for g in prange(games):
        np.random.seed(seed + g)
        boards = np.zeros((MAX_PLAYS + 50, 52), np.int8)
        flip = np.zeros(52, np.int8)
        active, values = np.zeros(80, np.int64), np.zeros(80)
        hidden, out = np.zeros(net[1].size), np.zeros(OUTPUTS)
        other = np.zeros(rival[1].size)
        board, mine = start_board(), g % 2 == 0
        while True:
            a, b = np.random.randint(1, 7), np.random.randint(1, 7)
            first, last = plays(board, a, b, boards)
            if last > first:
                if mine:
                    k = best(net, boards, first, last, flip, active, values, hidden, out)
                else:
                    k = best(rival, boards, first, last, flip, active, values, other, out)
                board[:] = boards[k]
            turned(board, flip)
            if board[0] == 15:
                result(flip, out)
                totals[g] = (1 + out[3] + out[4]) * (1 if mine else -1)
                break
            board[:] = flip
            mine = not mine
    return totals.mean(), totals.std() / np.sqrt(games)


def fresh(hidden, seed):
    rng = np.random.default_rng(seed)
    return (
        rng.normal(0, 0.1, (INPUTS, hidden)),
        rng.normal(0, 0.1, hidden),
        rng.normal(0, 0.1, (OUTPUTS, hidden)),
        np.zeros(OUTPUTS),
    )


HEADER = '''"""What the `dificil` bot learned of backgammon by playing against itself: the weights
of its network (`evaluate.py`), in thousandths. Written by `tools/backgammon/train.py`.
"""

import base64
from array import array

HIDDEN = {hidden}
WEIGHTS = array("h", base64.b64decode(
'''


def write(net):
    flat = np.concatenate([part.ravel() for part in net]) * SCALE
    if np.abs(flat).max() > 32767:
        sys.exit("a weight doesn't fit")
    text = base64.b64encode(np.round(flat).astype("<i2").tobytes()).decode()
    lines = [f'    "{text[i : i + 90]}"\n' for i in range(0, len(text), 90)]
    OUT.write_text(HEADER.format(hidden=net[1].size) + "".join(lines) + "))\n")


def check(rolls):
    """The boards this file finds are the engine's, on boards of random partidas."""
    sys.path.insert(0, str(ROOT / "backend"))
    from app.backgammon import board as engine

    rng = np.random.default_rng(1)
    boards = np.zeros((MAX_PLAYS + 50, 52), np.int8)
    at = engine.Position(engine.START, engine.START)
    for _ in range(rolls):
        a, b = (int(n) for n in rng.integers(1, 7, 2))
        first, last = plays(np.array(at.mine + at.theirs, np.int8), a, b, boards)
        mine = {tuple(int(n) for n in row) for row in boards[first:last]}
        found = engine.plays(at, engine.to_play((a, b)))
        if mine != {p.mine + p.theirs for p in found}:
            sys.exit(f"different moves: {at} with {a} {b}")
        if found:
            at = list(found)[rng.integers(len(found))]
        over = at.mine[engine.OFF] == engine.CHECKERS
        at = engine.Position(engine.START, engine.START) if over else at.turned()
    print(f"the same moves in {rolls} rolls")


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--games", type=int, default=600_000)
    args.add_argument("--hidden", type=int, default=80)
    args.add_argument("--seed", type=int, default=1)
    args.add_argument("--check", type=int, metavar="ROLLS", help="compare the moves and stop")
    options = args.parse_args()
    if options.check:
        return check(options.check)

    net, rounds = fresh(options.hidden, options.seed), 24
    before, began = tuple(part.copy() for part in net), time.time()
    for r in range(rounds):
        rate = 0.1 * 0.02 ** (r / (rounds - 1))
        turns = train(net, options.games // rounds, rate, options.seed * 100 + r)
        points, error = duel(net, before, 4000, r * 10_000)
        print(
            f"{time.time() - began:6.0f} s, round {r + 1}/{rounds}, rate {rate:.4f}: "
            f"{turns:.0f} turns a partida, {points:+.3f} ± {error:.3f} against the round before",
            flush=True,
        )
        before = tuple(part.copy() for part in net)
        write(net)


if __name__ == "__main__":
    main()
