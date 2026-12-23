"""API models of the rooms where an online game is set up (app/games/room.py)."""

from typing import Annotated, Literal

from pydantic import BaseModel, Field

from app.games.canasta.schemas import CanastaOptions
from app.games.casita.schemas import CasitaOptions
from app.games.chancho.schemas import ChanchoOptions
from app.games.characters import Character
from app.games.chinchon.schemas import ChinchonOptions
from app.games.conga.schemas import CongaOptions
from app.games.domino.schemas import DominoOptions
from app.games.escoba.schemas import EscobaOptions
from app.games.generala.schemas import GeneralaOptions
from app.games.naval.schemas import NavalOptions
from app.games.palabras.schemas import PalabrasOptions
from app.games.poker.schemas import PokerOptions
from app.games.schemas import GameOptions, SeatSetup
from app.games.table_schemas import READ, TableSeatView, TableView

MAX_PLACES = 6


class ChinchonRoomOptions(ChinchonOptions):
    players: int = Field(2, ge=2, le=4)


class CongaRoomOptions(CongaOptions):
    players: int = Field(2, ge=2, le=4)


class ChanchoRoomOptions(ChanchoOptions):
    players: int = Field(4, ge=3, le=6)


class CasitaRoomOptions(CasitaOptions):
    players: int = Field(2, ge=2, le=4)


class PalabrasRoomOptions(PalabrasOptions):
    players: int = Field(2, ge=2, le=4)


class GeneralaRoomOptions(GeneralaOptions):
    players: int = Field(2, ge=2, le=6)


class PokerRoomOptions(PokerOptions):
    players: int = Field(4, ge=2, le=6)


# What a room is set to: each game's own options, told apart by `game`.
RoomOptions = Annotated[
    GameOptions
    | EscobaOptions
    | ChinchonRoomOptions
    | CongaRoomOptions
    | ChanchoRoomOptions
    | CasitaRoomOptions
    | DominoOptions
    | PalabrasRoomOptions
    | GeneralaRoomOptions
    | CanastaOptions
    | NavalOptions
    | PokerRoomOptions,
    Field(discriminator="game"),
]


class RoomPlayer(BaseModel):
    """Who comes in."""

    name: str = Field("", max_length=40)
    character: Character | None = None  # kept if nobody else has it


class RoomCreate(RoomPlayer):
    options: RoomOptions


class RoomJoined(BaseModel):
    id: str
    token: str  # send it as X-Seat-Token, in the room and in its game


class RoomMove(BaseModel):
    member: str = Field(max_length=16)
    place: int = Field(ge=0, lt=MAX_PLACES)


class RoomBot(SeatSetup):
    kind: Literal["bot", "client_bot"]  # type: ignore[reportIncompatibleVariableOverride]
    # Every game's but truco's, whose server bots have a `bot_preset`
    level: Literal["facil", "normal", "dificil"] = "normal"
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
    place: int | None  # their seat once the game starts (in teams, even: team 0); None: waiting
    host: bool = False
    bot: str | None = None  # a bot's: `client_bot`, "preset:<key>" or "level:<level>"


class RoomView(TableView[RoomSeatView]):
    """A room: the people and bots in it (`seats`) and what they are about to play."""

    model_config = READ

    room: Literal[True] = True
    places: int  # how many play
    teams: bool  # two teams, on alternate places; else everyone plays alone
    options: RoomOptions
