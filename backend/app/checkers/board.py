"""The board and how the pieces move on it: every legal move of a position.

A cell is a number, row by row, as the white player sees the board: 0 is a8, 7 is h8 and 63 is
h1. A position is a list of 64: 0 is empty, 1 a white piece and 2 a white king; the black ones
are negative. The bots search with this same code, so it stays on plain numbers.

Rules cited as (D4.2) are in `docs/rulebook-checkers.md`.
"""

from collections.abc import Iterator
from typing import NamedTuple

SIDE = 8
CELLS = SIDE * SIDE
ROWS = 3  # of pieces each player starts with: twelve (D1.3)

WHITE, BLACK = 1, -1
MAN, KING = 1, 2

type Board = list[int]

_WAYS = ((-1, -1), (-1, 1), (1, -1), (1, 1))
_ALL = (0, 1, 2, 3)
_FORWARD = {WHITE: (0, 1), BLACK: (2, 3)}
_LAST_ROW = {WHITE: 0, BLACK: SIDE - 1}


def _ray(cell: int, down: int, right: int) -> tuple[int, ...]:
    row, col = divmod(cell, SIDE)
    out = []
    while 0 <= (row := row + down) < SIDE and 0 <= (col := col + right) < SIDE:
        out.append(row * SIDE + col)
    return tuple(out)


# From each cell, the ones along each of the four diagonals, the nearest first.
RAYS = tuple(tuple(_ray(c, *way) for way in _WAYS) for c in range(CELLS))


class Move(NamedTuple):
    """A whole move: where the piece starts and every cell it lands on, and what it takes."""

    path: tuple[int, ...]
    taken: tuple[int, ...] = ()

    @property
    def start(self) -> int:
        return self.path[0]

    @property
    def end(self) -> int:
        return self.path[-1]


def is_dark(cell: int) -> bool:
    """Only the dark cells are played on (D1.2)."""
    return sum(divmod(cell, SIDE)) % 2 == 1


def initial() -> Board:
    """Each player's pieces on the dark cells of their first three rows (D1.3)."""
    board = [0] * CELLS
    for cell in filter(is_dark, range(CELLS)):
        row = cell // SIDE
        if row < ROWS:
            board[cell] = BLACK * MAN
        elif row >= SIDE - ROWS:
            board[cell] = WHITE * MAN
    return board


def crowns(piece: int, cell: int) -> bool:
    """Whether this piece becomes a king on reaching this cell (D5.1)."""
    return abs(piece) == MAN and cell // SIDE == _LAST_ROW[piece]


def steps(board: Board, side: int) -> Iterator[Move]:
    """The moves that take nothing (D3.1, D5.2)."""
    for cell, piece in enumerate(board):
        if piece * side <= 0:
            continue
        man = piece == side * MAN
        for way in _FORWARD[side] if man else _ALL:
            for to in RAYS[cell][way]:
                if board[to]:
                    break
                yield Move((cell, to))
                if man:
                    break


def captures(board: Board, side: int) -> list[Move]:
    """Every chain of captures, each to its end (D4.1 to D4.4)."""
    out: list[Move] = []
    for cell, piece in enumerate(board):
        if piece * side > 0:
            board[cell] = 0  # it left: its own cell is free to land on or cross
            _chains(board, piece, side, (cell,), (), out)
            board[cell] = piece
    return out


def _chains(
    board: Board,
    piece: int,
    side: int,
    path: tuple[int, ...],
    taken: tuple[int, ...],
    out: list[Move],
) -> None:
    man = piece == side * MAN
    ends = True
    for way in _FORWARD[side] if man else _ALL:
        ray = RAYS[path[-1]][way]
        for i, cell in enumerate(ray):
            there = board[cell]
            if not there:
                if man:
                    break
                continue
            # What it took stays on the board until the move ends: never jumped twice (D4.4).
            if there * side > 0 or cell in taken:
                break
            for to in ray[i + 1 :]:
                if board[to]:
                    break
                ends = False
                _chains(board, piece, side, (*path, to), (*taken, cell), out)
                if man:
                    break
            break
    if ends and taken:
        out.append(Move(path, taken))


def worth(board: Board, move: Move) -> tuple[int, int, bool]:
    """What the law compares: how many it takes, how many of those are checkers, and whether a
    king takes them (D4.5)."""
    checkers = sum(abs(board[c]) == KING for c in move.taken)
    return len(move.taken), checkers, abs(board[move.start]) == KING


def lawful(board: Board, side: int) -> list[Move]:
    """The moves of `side` when taking is compulsory: the captures worth the most, or any move
    when there are none (D4.5)."""
    chains = captures(board, side)
    if not chains:
        return list(steps(board, side))
    if len(chains) == 1:
        return chains
    values = [worth(board, m) for m in chains]
    best = max(values)
    return [m for m, value in zip(chains, values, strict=True) if value == best]


def after(board: Board, move: Move) -> Board:
    """The position once `move` is made: what it took is off and a piece that got there is
    crowned."""
    out = board.copy()
    piece = out[move.path[0]]
    out[move.path[0]] = 0
    for cell in move.taken:
        out[cell] = 0
    end = move.path[-1]
    out[end] = piece * KING if crowns(piece, end) else piece
    return out


def name(cell: int) -> str:
    """`c3`: the column's letter and the row's number, as the board has them on its edge."""
    row, col = divmod(cell, SIDE)
    return f"{'abcdefgh'[col]}{SIDE - row}"
