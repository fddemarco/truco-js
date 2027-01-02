"""Registers Steal the house (`app/games/entry.py`)."""

from app.games.entry import GameEntry
from app.games.house.schemas import (
    HouseCreate,
    HousePlay,
    HouseRoomOptions,
    HouseSeatSetup,
    HouseView,
)
from app.games.house.session import HouseSession, config, seats

ENTRY = GameEntry(
    id="house",
    about=("Steal the house: create a match and play a card."),
    options=HouseRoomOptions,
    create=HouseCreate,
    seat=HouseSeatSetup,
    play=HousePlay,
    view=HouseView,
    session=HouseSession,
    config=config,
    seats=seats,
    places=lambda o: o.players,
)
