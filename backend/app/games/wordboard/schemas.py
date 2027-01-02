"""The word game's API models: creating a table, a move and the table as a seat sees it. They
extend the platform's (`app/games/table_schemas.py`). A tile is its letter, `?` for a joker."""

from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

from app.games.characters import Character, Marker
from app.games.table_schemas import (
    READ,
    EventView,
    GameSpeed,
    TableSeatView,
    TableView,
)
from app.wordboard.board import SIZE
from app.wordboard.bots import WordboardLevel
from app.wordboard.game import MAX_PLAYERS, MIN_PLAYERS
from app.wordboard.tiles import RACK, Language

Letter = Annotated[str, StringConstraints(to_upper=True, pattern="^[A-ZÑa-zñ]$")]
Tile = Annotated[str, StringConstraints(to_upper=True, pattern="^[A-ZÑa-zñ?]$")]


class WordboardSeatSetup(BaseModel):
    kind: Literal["human", "bot"]
    name: str = Field("", max_length=40)
    character: Character | None = None  # default: one free
    level: WordboardLevel = WordboardLevel.NORMAL  # a bot's
    marker: Marker | None = None  # a bot's badge


class WordboardOptions(BaseModel):
    """How a table of the word game plays, whoever sits at it."""

    game: Literal["wordboard"] = "wordboard"
    language: Language = Language.ES  # the tiles and the dictionary, whatever the app's language
    speed: GameSpeed = "normal"  # every table has it; nothing waits between hands here
    # Assisted: each human seat's view carries a `hint`, the play a hard bot would make.
    assisted: bool = False


class WordboardRoomOptions(WordboardOptions):
    """What a room is set to: its seats come from who is in it."""

    players: int = Field(2, ge=2, le=4)


class WordboardCreate(WordboardOptions):
    seats: list[WordboardSeatSetup] = Field(min_length=MIN_PLAYERS, max_length=MAX_PLAYERS)


class PlacedTile(BaseModel):
    """A tile on a square: its letter, and whether a joker stands for it."""

    model_config = READ

    row: int = Field(ge=0, lt=SIZE)
    col: int = Field(ge=0, lt=SIZE)
    letter: Letter
    joker: bool = False


class WordboardPlay(BaseModel):
    """`play` puts `tiles` on the board, `swap` changes the `letters` of the rack for others
    from the bag, `pass` passes."""

    kind: Literal["play", "swap", "pass"]
    tiles: list[PlacedTile] = Field([], max_length=RACK)
    letters: list[Tile] = Field([], max_length=RACK)
    since: int | None = None  # the last step the client has (see WordboardView.steps)


class WordView(BaseModel):
    model_config = READ

    word: str
    points: int


class WordPlayView(BaseModel):
    """A play: the tiles put down, the words made (the main one first) and the points."""

    model_config = READ

    seat: int
    tiles: list[PlacedTile]
    words: list[WordView]
    points: int
    full_rack: bool  # all seven tiles: the bonus is in `points`


class WordboardHintView(BaseModel):
    """What a hard bot would do: a play, or else `change` these tiles (none: pass)."""

    model_config = READ

    word: str | None = None
    points: int = 0
    tiles: list[PlacedTile] = []
    change: list[str] = []


class WordboardSeatView(TableSeatView):
    tiles: int  # how many tiles the seat holds
    score: int
    # Once finished: the tiles it was left with and what they changed its score by.
    left: list[str] = []
    adjustment: int = 0


class WordboardStepView(BaseModel):
    """One turn (or the deal) and what it set off, with the table right after it."""

    model_config = READ

    index: int
    seat: int | None = None  # who moved; None for the deal
    events: list[EventView]
    view: "WordboardView"


class WordboardView(TableView[WordboardSeatView]):
    """The word game's table as one seat (or a spectator) sees it. `score` is by seat. Events:
    `deal` (`seat` starts), `play` (`seat`, `words`, `points`: the play's, one number),
    `swap` (`seat`, `number` of tiles), `pass` (`seat`), `fin` (`seat` went out, or None;
    `points`: what each seat's tiles left change) and `result` (`points`: the final
    score)."""

    game: str = "wordboard"
    language: Language
    # The board, a string per row: a letter, in lower case where a joker stands for it, or "."
    rows: list[str]
    bag: int  # tiles left in it
    my_rack: list[str] = []
    turn: int = 0  # turns taken
    quiet: int = 0  # turns in a row without a word; `quiet_limit` ends the match
    quiet_limit: int
    last_play: WordPlayView | None = None
    assisted: bool = False  # the match gives hints
    hint: WordboardHintView | None = None  # assisted: a hard bot's play, on their turn
    winners: list[int] = []  # who won the match: several on a tie
    finished: bool = False
    # The steps after the request's `since` (on arrival: the ones since the viewer's last move,
    # played from `base`, the table before them).
    steps: list[WordboardStepView] = []
    base: "WordboardView | None" = None
