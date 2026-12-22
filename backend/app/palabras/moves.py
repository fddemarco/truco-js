"""Every play a rack can make on a board, with its points: what the server's bots and the hints
choose from.

The search is Appel and Jacobson's: a play crosses an "anchor" (an empty square beside a tile),
so from each anchor of a line it goes left with tiles of the rack, then right along the
dictionary's graph, keeping only letters that also make a word across. What the rack can start
a word with doesn't depend on the board, so it is worked out once per rack. Columns are the rows
of the board turned over.
"""

from collections import Counter
from collections.abc import Sequence
from dataclasses import dataclass

from app.palabras.board import CENTRE, EMPTY, FULL_RACK, LETTER, SIZE, SQUARES, WORD, Board, Placed
from app.palabras.lexicon import INDEX, ROOT, Lexicon
from app.palabras.tiles import ALPHABET, COMODIN, RACK, TileSet

BLANK = len(ALPHABET)  # a comodín in a rack's counts; a letter it stands for is 32 + the letter
AS_COMODIN = 32
ALL = (1 << len(ALPHABET)) - 1


@dataclass(frozen=True)
class Found:
    """A play: its points, its main word and where it starts, and the tiles it takes."""

    points: int
    word: str
    row: int
    col: int
    down: bool
    placed: tuple[Placed, ...]
    crosses: tuple[str, ...]  # the words it makes across


def _across(board: list[list[str]], lexicon: Lexicon, values: dict[str, int]):
    """For every empty square of a board, the letters that make a word with the tiles above and
    below it (a mask), and what those tiles are worth (None: there are none)."""
    masks = [[ALL] * SIZE for _ in range(SIZE)]
    sums: list[list[int | None]] = [[None] * SIZE for _ in range(SIZE)]
    around: list[list[tuple[str, str] | None]] = [[None] * SIZE for _ in range(SIZE)]
    for col in range(SIZE):
        for row in range(SIZE):
            if board[row][col] != EMPTY:
                continue
            top = row
            while top > 0 and board[top - 1][col] != EMPTY:
                top -= 1
            end = row + 1
            while end < SIZE and board[end][col] != EMPTY:
                end += 1
            if end - top == 1:
                continue
            above = "".join(board[r][col] for r in range(top, row))
            below = "".join(board[r][col] for r in range(row + 1, end))
            at = ROOT
            for letter in above.upper():
                at = next((n for x, n, _ in lexicon.node(at) if x == INDEX[letter]), 0)
            mask = 0
            for x, child, is_end in lexicon.node(at):
                node, ends = child, is_end
                for letter in below.upper():
                    step = next((e for e in lexicon.node(node) if e[0] == INDEX[letter]), None)
                    if step is None:
                        ends = False
                        break
                    _, node, ends = step
                if ends:
                    mask |= 1 << x
            masks[row][col] = mask
            sums[row][col] = sum(values[c] for c in above + below if c.isupper())
            around[row][col] = (above.upper(), below.upper())
    return masks, sums, around


def _starts(lexicon: Lexicon, counts: list[int]) -> list[list[tuple[int, tuple[int, ...]]]]:
    """What the rack can start a word with, by length: the node reached and the tiles used."""
    out: list[list[tuple[int, tuple[int, ...]]]] = [[(ROOT, ())]]
    for _ in range(RACK - 1):
        longer = []
        for at, used in out[-1]:
            for x, child, _ in lexicon.node(at):
                if not child:
                    continue
                if used.count(x) < counts[x]:
                    longer.append((child, (*used, x)))
                elif sum(u >= AS_COMODIN for u in used) < counts[BLANK]:
                    # A comodín only stands for a letter the rack has run out of: the same
                    # play with the letter itself is worth more.
                    longer.append((child, (*used, x + AS_COMODIN)))
        out.append(longer)
    return out


def plays(board: Board, rack: Sequence[str], lexicon: Lexicon, tiles: TileSet) -> list[Found]:
    """Every play of `rack`. With two comodines in hand only one is used: the search with both
    takes far longer and hardly ever finds a better play."""
    held = Counter(rack)
    held[COMODIN] = min(held[COMODIN], 1)
    counts = [held[letter] for letter in ALPHABET] + [held[COMODIN]]
    starts = _starts(lexicon, counts)
    size = len(rack)
    found: list[Found] = []
    turned = [list(column) for column in zip(*board.rows, strict=True)]
    first = board.empty
    for down, rows in ((False, board.rows), (True, turned)):
        masks, sums, around = _across(rows, lexicon, tiles.values)
        for row in range(SIZE):
            line = _Line(lexicon, tiles, counts, starts, size, rows[row], row, down)
            line.masks, line.sums, line.around = masks[row], sums[row], around[row]
            line.search(found, first)
    return found


class _Line:
    """One row (or column, `down`) of the board being searched."""

    masks: list[int]
    sums: list[int | None]
    around: list[tuple[str, str] | None]

    def __init__(self, lexicon, tiles, counts, starts, size, cells, row, down) -> None:
        self.node = lexicon.node
        self.values = [tiles.values.get(x, 0) for x in ALPHABET]
        self.counts: list[int] = list(counts)
        self.starts = starts
        self.size = size
        self.cells: list[str] = cells
        self.row, self.down = row, down
        # The letter on each square (with its worth), or None; one more past the edge.
        self.fixed = [None if c == EMPTY else INDEX[c.upper()] for c in cells] + [None]
        self.worth = [tiles.values[c] if c.isupper() else 0 for c in cells]
        squares = [SQUARES[i][row] if down else SQUARES[row][i] for i in range(SIZE)]
        self.letter = [LETTER.get(s, 1) for s in squares]
        self.word = [WORD.get(s, 1) for s in squares]
        self.tiles: list[tuple[int, int]] = []  # the tiles put down so far: column, letter

    def search(self, found: list[Found], first: bool) -> None:
        fixed = self.fixed
        self.found = found
        last = -1  # the last anchor: tiles to the left of the next one stop before it
        for col in range(SIZE):
            if fixed[col] is not None:
                continue
            beside = (col > 0 and fixed[col - 1] is not None) or fixed[col + 1] is not None
            anchor = (
                (self.row == CENTRE and col == CENTRE)
                if first
                else beside or self.sums[col] is not None
            )
            if not anchor:
                continue
            self.anchor = col
            if col > 0 and fixed[col - 1] is not None:
                self._after_tiles(col)
            else:
                self._after_rack(col, min(col - last - 1, self.size - 1))
            last = col

    def _after_tiles(self, col: int) -> None:
        """The word starts with the tiles right before the anchor."""
        left = col
        while left > 0 and self.fixed[left - 1] is not None:
            left -= 1
        at, worth = ROOT, 0
        for i in range(left, col):
            at = next((n for x, n, _ in self.node(at) if x == self.fixed[i]), 0)
            if not at:
                return
            worth += self.worth[i]
        self.start = left
        self._extend(col, at, False, worth, 1, 0)

    def _after_rack(self, col: int, most: int) -> None:
        """The word starts with up to `most` tiles of the rack before the anchor (no tile lies
        beside those squares, so nothing is made across)."""
        for length in range(most + 1):
            self.start = start = col - length
            for at, used in self.starts[length]:
                worth, times = 0, 1
                for i, x in enumerate(used, start):
                    if x < AS_COMODIN:
                        self.counts[x] -= 1
                        worth += self.values[x] * self.letter[i]
                    else:
                        self.counts[BLANK] -= 1
                    times *= self.word[i]
                    self.tiles.append((i, x))
                self._extend(col, at, False, worth, times, 0)
                for x in used:
                    self.counts[x if x < AS_COMODIN else BLANK] += 1
                self.tiles.clear()

    def _extend(self, col: int, at: int, ends: bool, worth: int, times: int, across: int) -> None:
        """Go on right from `col`, the graph at `at`; `ends`: what is there so far is a word."""
        here = self.fixed[col]
        if here is not None:
            for x, child, is_end in self.node(at):
                if x == here:
                    self._extend(col + 1, child, is_end, worth + self.worth[col], times, across)
                    return
            return
        if ends and col > self.anchor:
            self._keep(col, worth * times + across)
        if col == SIZE or not at:
            return
        mask, beside = self.masks[col], self.sums[col]
        letter_times, word_times = self.letter[col], self.word[col]
        counts, tiles = self.counts, self.tiles
        for x, child, is_end in self.node(at):
            if not mask >> x & 1:
                continue
            if counts[x]:
                slot, shown, value = x, x, self.values[x] * letter_times
            elif counts[BLANK]:
                slot, shown, value = BLANK, x + AS_COMODIN, 0
            else:
                continue
            counts[slot] -= 1
            tiles.append((col, shown))
            made = across if beside is None else across + (beside + value) * word_times
            self._extend(col + 1, child, is_end, worth + value, times * word_times, made)
            tiles.pop()
            counts[slot] += 1

    def _keep(self, end: int, points: int) -> None:
        if self.down and len(self.tiles) == 1 and self.around[self.tiles[0][0]] is not None:
            return  # one tile making a word both ways: found along its row already
        if len(self.tiles) == RACK:
            points += FULL_RACK
        row, down = self.row, self.down
        placed, letters, crosses = [], [c.upper() for c in self.cells], []
        for i, x in self.tiles:
            letter = ALPHABET[x & 31]
            letters[i] = letter
            r, c = (i, row) if down else (row, i)
            placed.append(Placed(r, c, letter, x >= AS_COMODIN))
            sides = self.around[i]
            if sides is not None:
                crosses.append(sides[0] + letter + sides[1])
        r, c = (self.start, row) if down else (row, self.start)
        word = "".join(letters[self.start : end])
        self.found.append(Found(points, word, r, c, down, tuple(placed), tuple(crosses)))
