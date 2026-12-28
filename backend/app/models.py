from datetime import UTC, datetime
from enum import StrEnum
from typing import Any
from uuid import uuid4

from pydantic import ConfigDict
from sqlalchemy import BigInteger
from sqlmodel import JSON, Column, Field, SQLModel

from app.truco.config import Format


def utcnow() -> datetime:
    return datetime.now(UTC)


# Response models: fields with defaults are always present in output, so mark
# them required in the OpenAPI schema (gives non-optional TS types).
# Any: SQLModel types `model_config` as its own (private) config class, a ConfigDict all the same.
READ_CONFIG: Any = ConfigDict(json_schema_serialization_defaults_required=True)


class GameRecord(SQLModel, table=True):
    """A running game, pickled and signed by app/games/registry.py: every request loads it and
    saves it back. Internal: never returned by the API."""

    id: str = Field(primary_key=True)
    # The game it plays (a `GameKind`): truco for every game stored before there were others.
    game: str = Field(default="truco", sa_column_kwargs={"server_default": "truco"})
    state: bytes
    # Bumped by every save; a save only lands on the revision it loaded (optimistic locking).
    revision: int = 0
    finished: bool = False
    updated_at: datetime = Field(default_factory=utcnow, index=True)
    # Who created it: a keyed hash of their address (app/ratelimit.py), for the limit of open
    # games per creator. None: created before the limit, or by a test.
    creator: str | None = Field(default=None, index=True, max_length=32)
    # Until the game starts: when it is dropped if its seats aren't all taken (the game's own
    # `lobby_until`, kept here so `sweep` finds it). None once started.
    lobby_until: datetime | None = Field(default=None, index=True)
    # Bumped by every save that changes what any viewer sees (a move, a deal, a seat, a look;
    # not presence alone): with `wake_at`, all a conditional poll reads (app/routers/games.py).
    view_rev: int = Field(default=0, sa_column_kwargs={"server_default": "0"})
    # The table's next moment of its own (epoch ms on its clock): a deal, a bot's hand, the
    # lobby's deadline. A request from then on must load the game. None: none due.
    wake_at: int | None = Field(default=None, sa_type=BigInteger)


class GameStep(SQLModel, table=True):
    """One step of a game (a pickled `session.Step`), stored apart so a request loads only the
    steps its view needs. Internal."""

    game_id: str = Field(primary_key=True)
    index: int = Field(primary_key=True)
    state: bytes


class TrainingGame(SQLModel, table=True):
    """A strict pica-pica partido a player won against a client-side bot, kept as training
    material for stronger bots (`POST /api/training/wins`). `manos` is the bot lab's golden
    games' shape: every mano's dealer, both hands and every move as [seat, code]."""

    __tablename__ = "training_game"  # pyright: ignore[reportAssignmentType] (SQLModel types it as declared_attr)

    id: int | None = Field(default=None, primary_key=True)
    game_id: str = Field(index=True, unique=True, max_length=64)
    bot: str = Field(index=True, max_length=40)  # the rival's roster name
    player: str = Field(default="", max_length=40)  # the winner's name at the table
    seat: int  # the player's seat
    target: int
    score: list[int] = Field(sa_column=Column(JSON, nullable=False))  # final, by seat
    manos: list[dict[str, Any]] = Field(sa_column=Column(JSON, nullable=False))
    created_at: datetime = Field(default_factory=utcnow, index=True)


class TrainingGameRead(SQLModel):
    model_config = READ_CONFIG

    id: int
    game_id: str
    bot: str
    created_at: datetime


class RateHit(SQLModel, table=True):
    """One request counted by app/ratelimit.py. Internal."""

    id: int | None = Field(default=None, primary_key=True)
    key: str = Field(index=True)  # bucket + keyed hash of the client's address
    at: datetime = Field(default_factory=utcnow, index=True)


class Account(SQLModel, table=True):
    """A player who signed in with Google (app/routers/account.py). Neither their name nor their
    email: only Google's id for them. What they have is their `AccountMovement`s. Internal."""

    id: str = Field(default_factory=lambda: uuid4().hex, primary_key=True, max_length=32)
    google_sub: str = Field(index=True, unique=True, max_length=255)
    created_at: datetime = Field(default_factory=utcnow)
    # Written by every request: it is also what makes an account's requests wait for each other.
    seen_at: datetime = Field(default_factory=utcnow)


class AccountSession(SQLModel, table=True):
    """A device where an account is signed in. Internal."""

    __tablename__ = "account_session"  # pyright: ignore[reportAssignmentType] (SQLModel types it as declared_attr)

    token_hash: str = Field(primary_key=True, max_length=64)  # the token itself is never kept
    account_id: str = Field(foreign_key="account.id", index=True, max_length=32)
    expires_at: datetime


class Movement(StrEnum):
    """What a movement is for; its `what`, in brackets."""

    IMPORT = "import"  # the fósforos the phone had before the account ("phone")
    GIFT = "gift"  # given once ever: an achievement's level, the stickers' (its id)
    ITEM = "item"  # a thing of the shop's (its id)
    WAIT = "wait"  # a wait of the story's, skipped (an id the app makes up)
    RENAME = "rename"  # another username (an id the app makes up)


class AccountMovement(SQLModel, table=True):
    """Fósforos that came into an account or left it (app/accounts/ledger.py). Rows are added and
    never changed, and one of the same kind for the same thing can't be twice. Internal."""

    __tablename__ = "account_movement"  # pyright: ignore[reportAssignmentType] (SQLModel types it as declared_attr)

    account_id: str = Field(foreign_key="account.id", primary_key=True, max_length=32)
    # Text, not a database enum: a new kind needs no migration.
    kind: str = Field(primary_key=True, max_length=20)
    what: str = Field(primary_key=True, max_length=80)
    fosforos: int  # negative when they are spent
    at: datetime = Field(default_factory=utcnow)


class AccountRead(SQLModel):
    model_config = READ_CONFIG

    fosforos: int
    items: list[str]  # the shop's things it has, by id
    gifts: list[str]  # what was given only once and was, by id


class Canto(StrEnum):
    ENVIDO = "envido"
    TRUCO = "truco"


class WinRate(SQLModel, table=True):
    """A hand's strength for one canto, written by `experiments/win_rates.py` (read-only for the
    API). Compressed to what decides the canto: envido rows are a tanto, truco rows a set of
    truco ranks (Anexo A) and the card order every player used."""

    __tablename__ = "win_rate"  # pyright: ignore[reportAssignmentType] (SQLModel types it as declared_attr)

    id: int | None = Field(default=None, primary_key=True)
    format: Format  # pica_pica or redonda
    canto: Canto
    policy: str | None = None  # truco: every player's CardOrder
    tanto: int | None = None  # envido rows
    ranks: str | None = None  # truco rows: "14-10-1", strongest first
    strength: float  # mean of by_seat: the chance at a random seat
    by_seat: list[float] = Field(sa_column=Column(JSON))  # win rate by seat from the mano
    samples: float  # rival deals behind each seat's rate (all of them when exact)
    exact: bool  # counted over every deal (pica-pica), else Monte Carlo (redonda)


class WinRateRead(SQLModel):
    model_config = READ_CONFIG

    format: Format
    canto: Canto
    policy: str | None = None
    tanto: int | None = None
    ranks: list[int] | None = None
    strength: float
    by_seat: list[float]
    samples: float
    exact: bool


class WinRatePage(SQLModel):
    model_config = READ_CONFIG

    total: int
    items: list[WinRateRead]
