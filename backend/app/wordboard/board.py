"""The board (P3): 13 by 13, its special squares and what a play on it is worth (P4, P6).

The special squares turn around the centre like a pinwheel: each arm is the one before it a
quarter turn on. It is this game's own layout.
"""

from collections.abc import Sequence
from dataclasses import dataclass, field

from app.wordboard.lexicon import Lexicon
from app.wordboard.tiles import JOKER, RACK, TileSet

SIZE = 13
CENTRE = SIZE // 2
FULL_RACK = 40  # the bonus for playing seven tiles at once (P6.4)
EMPTY = "."

# One arm, from the centre outwards: rows and columns away from it, and the square. "2" and "3"
# multiply the letter, "D" and "T" (doble, triple) the word.
ARM: tuple[tuple[int, int, str], ...] = (
    (-2, 1, "2"),
    (-3, 3, "D"),
    (-2, 4, "3"),
    (-4, -1, "2"),
    (-5, 1, "D"),
    (-5, 5, "3"),
    (-6, -2, "T"),
    (-6, 4, "2"),
    (-3, -5, "2"),
)


def _squares() -> list[str]:
    grid = [[EMPTY] * SIZE for _ in range(SIZE)]
    grid[CENTRE][CENTRE] = "D"  # the sun: the first word crosses it (P3.2)
    for row, col, kind in ARM:
        for _ in range(4):
            grid[CENTRE + row][CENTRE + col] = kind
            row, col = col, -row
    return ["".join(line) for line in grid]


SQUARES = _squares()
LETTER = {"2": 2, "3": 3}
WORD = {"D": 2, "T": 3}


class WordboardError(ValueError):
    """A play the rules don't allow."""


class UnknownWords(WordboardError):
    """Words that aren't in the dictionary (P5.1): the play comes back, the turn goes on."""

    def __init__(self, words: list[str]) -> None:
        super().__init__(f"not in the dictionary: {', '.join(words)}")
        self.words = words


@dataclass(frozen=True)
class Placed:
    """A tile put on the board: its letter, and whether a joker is standing for it."""

    row: int
    col: int
    letter: str
    joker: bool = False

    @property
    def tile(self) -> str:
        return JOKER if self.joker else self.letter

    @property
    def shown(self) -> str:
        return self.letter.lower() if self.joker else self.letter


@dataclass(frozen=True)
class Word:
    text: str
    points: int


@dataclass(frozen=True)
class Play:
    """What a legal placement makes: its words, the main one first, and its points."""

    placed: tuple[Placed, ...]
    words: tuple[Word, ...]
    points: int
    full_rack: bool


@dataclass
class Board:
    rows: list[list[str]] = field(default_factory=lambda: [[EMPTY] * SIZE for _ in range(SIZE)])

    @property
    def empty(self) -> bool:
        return all(c == EMPTY for row in self.rows for c in row)

    def at(self, row: int, col: int) -> str:
        """The tile there, or `EMPTY`, also past the edge."""
        return self.rows[row][col] if 0 <= row < SIZE and 0 <= col < SIZE else EMPTY

    def lines(self) -> list[str]:
        return ["".join(row) for row in self.rows]

    def put(self, placed: Sequence[Placed]) -> None:
        for p in placed:
            self.rows[p.row][p.col] = p.shown

    def play(self, placed: Sequence[Placed], tiles: TileSet, words: Lexicon) -> Play:
        """Check a placement and count it, without putting it down. Raises `WordboardError`."""
        if any(p.letter == JOKER or p.letter not in tiles.values for p in placed):
            raise WordboardError("not a letter of this language")
        down = self._check(placed)
        new = {(p.row, p.col): p for p in placed}
        found = [self._word(placed[0], down, new, tiles)]
        found += [self._word(p, not down, new, tiles) for p in placed]
        made = tuple(w for w in found if w is not None)
        if not made:
            raise WordboardError("a play makes a word of two letters at least")
        unknown = [w.text for w in made if w.text not in words]
        if unknown:
            raise UnknownWords(list(dict.fromkeys(unknown)))
        full = len(placed) == RACK
        points = sum(w.points for w in made) + (FULL_RACK if full else 0)
        ordered = tuple(sorted(placed, key=lambda p: (p.row, p.col)))
        return Play(ordered, made, points, full)

    def _check(self, placed: Sequence[Placed]) -> bool:
        """Whether the tiles can lie there (P4.1 to P4.3); returns whether they go down."""
        if not placed:
            raise WordboardError("a play puts at least one tile down")
        cells = {(p.row, p.col) for p in placed}
        if len(cells) != len(placed):
            raise WordboardError("two tiles on one square")
        for p in placed:
            if not (0 <= p.row < SIZE and 0 <= p.col < SIZE):
                raise WordboardError("outside the board")
            if self.at(p.row, p.col) != EMPTY:
                raise WordboardError("that square is taken")
        rows, cols = {r for r, _ in cells}, {c for _, c in cells}
        if len(rows) > 1 and len(cols) > 1:
            raise WordboardError("the tiles go in one line")
        for row in range(min(rows), max(rows) + 1):
            for col in range(min(cols), max(cols) + 1):
                if (row, col) not in cells and self.at(row, col) == EMPTY:
                    raise WordboardError("the tiles leave a gap")
        if self.empty:
            if (CENTRE, CENTRE) not in cells:
                raise WordboardError("the first word crosses the centre")
        elif not any(self._touches(r, c) for r, c in cells):
            raise WordboardError("the word has to touch the ones on the board")
        if len(placed) == 1:  # one tile: along the word it extends
            p = placed[0]
            return self.at(p.row, p.col - 1) == self.at(p.row, p.col + 1) == EMPTY
        return len(rows) > 1

    def _touches(self, row: int, col: int) -> bool:
        around = ((row - 1, col), (row + 1, col), (row, col - 1), (row, col + 1))
        return any(self.at(r, c) != EMPTY for r, c in around)

    def _word(
        self, start: Placed, down: bool, new: dict[tuple[int, int], Placed], tiles: TileSet
    ) -> Word | None:
        """The word through `start` in one direction, and its points (P6.1 to P6.3); None for a
        letter alone. Special squares count only under the tiles just put down."""
        step_row, step_col = (1, 0) if down else (0, 1)

        def letter(row: int, col: int) -> str:
            p = new.get((row, col))
            return p.shown if p is not None else self.at(row, col)

        row, col = start.row, start.col
        while letter(row - step_row, col - step_col) != EMPTY:
            row, col = row - step_row, col - step_col
        text, points, times = "", 0, 1
        while (shown := letter(row, col)) != EMPTY:
            value = tiles.values[shown] if shown.isupper() else 0
            if (row, col) in new:
                square = SQUARES[row][col]
                value *= LETTER.get(square, 1)
                times *= WORD.get(square, 1)
            text, points = text + shown.upper(), points + value
            row, col = row + step_row, col + step_col
        return Word(text, points * times) if len(text) > 1 else None
