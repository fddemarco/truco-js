"""A match of the word game (docs/rulebook-wordboard.md, cited as (P4.2)): each player in turn
puts a word on the board, changes tiles or passes, until someone runs out of tiles.

`Match` holds everything and draws from the `rng` it is given. It keeps the language, not the
dictionary, so a stored match stays small.
"""

import random
from collections import Counter
from collections.abc import Sequence
from dataclasses import dataclass, field

from app.wordboard.board import Board, Placed, Play, WordboardError
from app.wordboard.lexicon import Lexicon, lexicon
from app.wordboard.tiles import RACK, TILES, Language, TileSet, draw

MIN_PLAYERS, MAX_PLAYERS = 2, 4
QUIET_ROUNDS = 2  # rounds in a row without a word that end the match (P7.2)


@dataclass(frozen=True)
class Config:
    players: int = 2
    language: Language = Language.ES

    def __post_init__(self) -> None:
        if not MIN_PLAYERS <= self.players <= MAX_PLAYERS:
            raise WordboardError(f"{MIN_PLAYERS} to {MAX_PLAYERS} players")


@dataclass(frozen=True)
class Event:
    """`deal` (`seat` starts), `play` (`play`), `swap` (`number` of tiles), `pass`, and at
    the end `fin` (`points` each seat gains or loses for the tiles left, `seat` who went out)
    and `result` (`points`: the final score)."""

    kind: str
    seat: int | None = None
    play: Play | None = None
    number: int | None = None
    points: tuple[int, ...] = ()


@dataclass
class Match:
    config: Config
    rng: random.Random
    board: Board = field(default_factory=Board)
    racks: list[list[str]] = field(default_factory=list)
    scores: list[int] = field(default_factory=list)
    bag: list[str] = field(default_factory=list)
    to_act: int | None = None
    turn: int = 0  # turns taken
    quiet: int = 0  # turns in a row without a word
    events: list[Event] = field(default_factory=list)
    # Once finished: what each seat gained or lost for the tiles left (P7.3).
    adjustments: list[int] | None = None

    def __post_init__(self) -> None:
        n = self.config.players
        self.racks = [[] for _ in range(n)]
        self.scores = [0] * n
        self.bag = self.tiles.bag()

    @property
    def tiles(self) -> TileSet:
        return TILES[self.config.language]

    @property
    def lexicon(self) -> Lexicon:
        return lexicon(self.config.language)

    @property
    def dealt(self) -> bool:
        return self.to_act is not None or self.finished

    @property
    def finished(self) -> bool:
        return self.adjustments is not None

    @property
    def winners(self) -> list[int]:
        """Who has the most points, once finished: several on a tie (P7.4)."""
        if not self.finished:
            return []
        best = max(self.scores)
        return [seat for seat, score in enumerate(self.scores) if score == best]

    def deal(self) -> None:
        """Seven tiles each, and who starts is drawn (P2)."""
        if self.dealt:
            raise WordboardError("already dealt")
        for rack in self.racks:
            rack += draw(self.bag, RACK, self.rng)
        self.to_act = self.rng.randrange(self.config.players)
        self.events.append(Event("deal", self.to_act))

    # --- a turn ---------------------------------------------------------------------------

    def check(self, seat: int, placed: Sequence[Placed]) -> Play:
        """The play `seat` would make, checked and counted, without making it."""
        self._turn_of(seat)
        self._holds(seat, [p.tile for p in placed])
        return self.board.play(placed, self.tiles, self.lexicon)

    def play(self, seat: int, placed: Sequence[Placed]) -> Play:
        """Put a word on the board and draw as many tiles (P4)."""
        play = self.check(seat, placed)
        self.board.put(placed)
        self._take(seat, [p.tile for p in placed])
        self.scores[seat] += play.points
        self.racks[seat] += draw(self.bag, len(placed), self.rng)
        self.events.append(Event("play", seat, play=play))
        self.quiet = 0
        self._next()
        return play

    def swap(self, seat: int, letters: Sequence[str]) -> None:
        """Change tiles for as many from the bag, instead of playing (P4.5)."""
        self._turn_of(seat)
        if not letters:
            raise WordboardError("choose the tiles to change")
        self._holds(seat, letters)
        if len(letters) > len(self.bag):
            raise WordboardError("there aren't that many tiles in the bag")
        self._take(seat, letters)
        self.racks[seat] += draw(self.bag, len(letters), self.rng)
        self.bag += letters  # after drawing: nobody gets back what they put in
        self.events.append(Event("swap", seat, number=len(letters)))
        self.quiet += 1
        self._next()

    def skip(self, seat: int) -> None:
        """Pass the turn (P4.6)."""
        self._turn_of(seat)
        self.events.append(Event("pass", seat))
        self.quiet += 1
        self._next()

    # --- internals ------------------------------------------------------------------------

    def _turn_of(self, seat: int) -> None:
        if self.finished:
            raise WordboardError("the match is over")
        if self.to_act != seat:
            raise WordboardError("not your turn")

    def _holds(self, seat: int, letters: Sequence[str]) -> None:
        if Counter(letters) - Counter(self.racks[seat]):
            raise WordboardError("you don't have those tiles")

    def _take(self, seat: int, letters: Sequence[str]) -> None:
        for letter in letters:
            self.racks[seat].remove(letter)

    def _next(self) -> None:
        assert self.to_act is not None
        seat = self.to_act
        self.turn += 1
        if not self.racks[seat]:  # nothing left to draw either (P7.1)
            self._finish(seat)
        elif self.quiet >= QUIET_ROUNDS * self.config.players:
            self._finish(None)
        else:
            self.to_act = (seat + 1) % self.config.players

    def _finish(self, out: int | None) -> None:
        """Everyone loses what their tiles are worth; who ran out of them gains it (P7.3)."""
        left = [sum(self.tiles.values[t] for t in rack) for rack in self.racks]
        change = [-points for points in left]
        if out is not None:
            change[out] = sum(left)
        self.adjustments = change
        self.scores = [score + c for score, c in zip(self.scores, change, strict=True)]
        self.to_act = None
        self.events.append(Event("fin", out, points=tuple(change)))
        self.events.append(Event("result", points=tuple(self.scores)))
