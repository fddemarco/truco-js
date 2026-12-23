"""Conga's API models: creating a table. A move is a `ChinchonPlay` and the table a
`ChinchonView` with `game` conga; the as de oros travels as the card it is (number 1, suit
`oro`), and is the comodín whenever the `deck` isn't 50."""

from typing import Literal

from pydantic import BaseModel, Field

from app.chinchon.bots import ChinchonLevel
from app.games.characters import Character, Marker
from app.games.table_schemas import GameSpeed


class CongaSeatSetup(BaseModel):
    kind: Literal["human", "bot"]
    name: str = Field("", max_length=40)
    character: Character | None = None  # default: one free
    level: ChinchonLevel = ChinchonLevel.NORMAL  # a bot's
    marker: Marker | None = None  # a bot's badge


class CongaOptions(BaseModel):
    """How a conga table plays, whoever sits at it."""

    game: Literal["conga"] = "conga"
    # 40 or 48 cards with the as de oros as comodín; 50: 48 and two comodines
    deck: Literal[40, 48, 50] = 40
    limit: Literal[70, 100, 150] = 100  # a player passing it is out
    reenganche: bool = True  # a player out may come back once, with the highest score
    # The wait after a hand's count before the next deal: normal, fast (half) or instant.
    speed: GameSpeed = "normal"
    # Assisted: each human seat's view carries a `hint`, the move a dificil bot would make.
    assisted: bool = False


class CongaRoomOptions(CongaOptions):
    """What a room is set to: its seats come from who is in it."""

    players: int = Field(2, ge=2, le=4)


class CongaCreate(CongaOptions):
    seats: list[CongaSeatSetup] = Field(min_length=2, max_length=4)  # one per player
