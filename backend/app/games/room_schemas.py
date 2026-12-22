"""API models of the rooms where an online game is set up (app/games/room.py)."""

from typing import Literal

from pydantic import BaseModel, Field

from app.games.characters import Character
from app.games.schemas import GameOptions, SeatSetup
from app.games.table_schemas import READ, TableSeatView, TableView

MAX_PLACES = 6


class RoomPlayer(BaseModel):
    """Who comes in."""

    name: str = Field("", max_length=40)
    character: Character | None = None  # kept if nobody else has it


class RoomCreate(RoomPlayer):
    options: GameOptions


class RoomJoined(BaseModel):
    id: str
    token: str  # send it as X-Seat-Token, in the room and in its game


class RoomMove(BaseModel):
    member: str = Field(max_length=16)
    place: int = Field(ge=0, lt=MAX_PLACES)


class RoomBot(SeatSetup):
    kind: Literal["bot", "client_bot"]  # type: ignore[reportIncompatibleVariableOverride]
    place: int = Field(ge=0, lt=MAX_PLACES)


class RoomBots(BaseModel):
    bots: list[RoomBot] = Field([], max_length=MAX_PLACES)


class HostedBot(BaseModel):
    token: str  # its seat's
    name: str  # its `client_bot`


class RoomStarted(BaseModel):
    """What the host's browser needs to run the game it started."""

    host_token: str
    bots: dict[int, HostedBot] = {}  # the client-side bots it plays, by seat


class RoomSeatView(TableSeatView):
    """Someone in the room; `seat` is only their position in the list."""

    model_config = READ

    id: str  # names them in the host's requests
    place: int | None  # their seat once the game starts (even: team 0); None: waiting
    host: bool = False
    bot: str | None = None  # a bot's name: `client_bot`, or "preset:<key>"


class RoomView(TableView[RoomSeatView]):
    """A room: the people and bots in it (`seats`) and what they are about to play."""

    model_config = READ

    room: Literal[True] = True
    places: int  # how many play
    options: GameOptions
