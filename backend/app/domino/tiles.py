"""The double-six set (D1)."""

from typing import NamedTuple

MAX_PIP = 6


class Tile(NamedTuple):
    """A tile by its two numbers, the lower first."""

    a: int
    b: int

    @property
    def double(self) -> bool:
        return self.a == self.b

    @property
    def pips(self) -> int:
        """Its points (D1.2)."""
        return self.a + self.b

    def has(self, number: int) -> bool:
        return number in (self.a, self.b)

    def other(self, number: int) -> int:
        """The number on the other half from `number`."""
        return self.b if self.a == number else self.a

    def __str__(self) -> str:
        return f"{self.b}-{self.a}"


def tile(x: int, y: int) -> Tile:
    """The tile with these numbers, in either order."""
    if not (0 <= x <= MAX_PIP and 0 <= y <= MAX_PIP):
        raise ValueError(f"no such tile: {x}-{y}")
    return Tile(min(x, y), max(x, y))


def full_set() -> list[Tile]:
    """The 28 tiles (D1.1)."""
    return [Tile(a, b) for a in range(MAX_PIP + 1) for b in range(a, MAX_PIP + 1)]


def pips(tiles: list[Tile]) -> int:
    return sum(t.pips for t in tiles)
