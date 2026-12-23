"""Damas' server bots, at three levels. All three look ahead with the same search; what changes is
how far and how carefully:

- `facil`: sees only its own move and what it takes, picks among the decent ones, and now and
  then moves without looking.
- `normal`: looks three moves ahead, and isn't sure between moves that are nearly as good.
- `dificil`: looks as far as `NODES` positions let it, one move further each time.

Where one may not take and be blown off for it (D6), `facil` is the one that forgets. The search
takes it that everyone takes what the law says.
"""

import random
from collections.abc import Mapping
from enum import StrEnum

from app.damas.board import CELLS, DAMA, MAN, SIDE, WHITE, Board, Move, after, lawful
from app.damas.game import REPEATS

WIN = 100_000
NODES = 15_000  # positions `dificil` looks at for a move: a third of a second on the server
MAX_DEPTH = 24
FORGETS = 0.3  # how often `facil` moves without looking

MAN_WORTH, DAMA_WORTH = 100, 330
HOME_ROW = 12  # a man still on its first row keeps the rival from crowning
MIDDLE = 3
DIAGONAL = 40  # the lone dama on the main diagonal can't be caught


class DamasLevel(StrEnum):
    FACIL = "facil"
    NORMAL = "normal"
    DIFICIL = "dificil"


def _man_values() -> list[int]:
    """What a white man is worth on each cell; a black one, on the cell turned around."""
    out = []
    for cell in range(CELLS):
        row, col = divmod(cell, SIDE)
        ahead = SIDE - 1 - row
        home = HOME_ROW if row == SIDE - 1 else 0
        out.append(MAN_WORTH + 2 * ahead + home + (MIDDLE if 2 <= col <= 5 else 0))
    return out


_MAN = _man_values()
_MAIN_DIAGONAL = tuple(row * SIDE + SIDE - 1 - row for row in range(SIDE))


def value(board: Board, side: int) -> int:
    """How good a quiet position is for `side`."""
    total = white = black = 0
    for cell, piece in enumerate(board):
        if piece > 0:
            white += 1
            total += _MAN[cell] if piece == MAN else DAMA_WORTH
        elif piece < 0:
            black += 1
            total -= _MAN[CELLS - 1 - cell] if piece == -MAN else DAMA_WORTH
    if white == 1 or black == 1:
        for owner, alone in ((WHITE, white == 1), (-WHITE, black == 1)):
            if alone and any(board[c] == owner * DAMA for c in _MAIN_DIAGONAL):
                total += owner * DIAGONAL
    # Ahead, fewer pieces on the board is better: it brings the end nearer.
    if total:
        total += (24 - white - black) * (1 if total > 0 else -1)
    return total * side


class _OutOfTime(Exception):
    pass


class _Search:
    def __init__(self, nodes: int) -> None:
        self.left = nodes

    def best(self, board: Board, side: int, depth: int, alpha: int, beta: int, ply: int) -> int:
        """The value of `board` for `side`, which is to move. Captures don't use up depth, so
        an exchange is always seen to its end."""
        self.left -= 1
        if self.left < 0:
            raise _OutOfTime
        moves = lawful(board, side)
        if not moves:
            return ply - WIN
        taking = bool(moves[0].taken)
        if depth <= 0 and not taking:
            return value(board, side)
        for move in moves:
            score = -self.best(
                after(board, move), -side, depth if taking else depth - 1, -beta, -alpha, ply + 1
            )
            if score > alpha:
                alpha = score
                if alpha >= beta:
                    break
        return alpha


def _scores(
    search: _Search,
    board: Board,
    side: int,
    moves: list[Move],
    depth: int,
    margin: int,
    seen: Mapping[tuple[int, ...], int],
) -> list[int]:
    """Each move's value. One worse than the best by more than `margin` only says so. Going back
    to a position is worth less to who is ahead, and nothing the third time (D7.4)."""
    out: list[int] = []
    top = -WIN * 2
    for move in moves:
        left = after(board, move)
        times = seen.get(tuple(left), 0)
        if times >= REPEATS - 1:
            score = 0
        else:
            floor = top - margin - 1
            score = -search.best(left, -side, depth - 1, -WIN * 2, -floor, 1)
            if times and score > 0:
                score //= 2
        out.append(score)
        top = max(top, score)
    return out


def choose(
    board: Board,
    side: int,
    level: DamasLevel,
    rng: random.Random,
    legal: list[Move],
    seen: Mapping[tuple[int, ...], int] | None = None,
) -> Move:
    """The bot's move, one of `legal`. `seen` counts the positions that already came up, which
    a bot that is ahead stays away from (D7.4)."""
    if not legal:
        raise ValueError("no move to choose from")
    if level == DamasLevel.FACIL and rng.random() < FORGETS:
        return rng.choice(legal)
    moves = lawful(board, side)
    rng.shuffle(moves)
    if len(moves) == 1:
        return moves[0]
    before = seen or {}

    if level == DamasLevel.DIFICIL:
        search = _Search(NODES)
        for depth in range(1, MAX_DEPTH):
            try:
                scores = _scores(search, board, side, moves, depth, 0, before)
            except _OutOfTime:
                break
            # The best first: the next, deeper look discards the rest sooner.
            order = sorted(range(len(moves)), key=lambda i: -scores[i])
            moves, scores = [moves[i] for i in order], [scores[i] for i in order]
            if abs(scores[0]) > WIN - MAX_DEPTH * 2:
                break
        return moves[0]

    depth, margin = (1, 45) if level == DamasLevel.FACIL else (3, 6)
    scores = _scores(_Search(WIN), board, side, moves, depth, margin, before)
    top = max(scores)
    return rng.choice([m for m, s in zip(moves, scores, strict=True) if s >= top - margin])


def blow(
    board: Board, side: int, cells: tuple[int, ...], level: DamasLevel, rng: random.Random
) -> int | None:
    """Which of the rival's pieces that didn't take to blow off, if any (D6.2)."""
    if not cells or (level == DamasLevel.FACIL and rng.random() < FORGETS):
        return None

    def without(cell: int) -> int:
        left = board.copy()
        left[cell] = 0
        return _Search(WIN).best(left, side, 2, -WIN * 2, WIN * 2, 0)

    return max(cells, key=without)
