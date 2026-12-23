"""Registers Chinchón (`app/games/entry.py`)."""

from app.games.chinchon.schemas import (
    ChinchonCreate,
    ChinchonPlay,
    ChinchonRoomOptions,
    ChinchonSeatSetup,
    ChinchonView,
)
from app.games.chinchon.session import ChinchonSession, config, seats
from app.games.entry import GameEntry

ENTRY = GameEntry(
    id="chinchon",
    about=("Chinchón: create a partida and move (draw, throw or cut)."),
    options=ChinchonRoomOptions,
    create=ChinchonCreate,
    seat=ChinchonSeatSetup,
    play=ChinchonPlay,
    view=ChinchonView,
    session=ChinchonSession,
    config=config,
    seats=seats,
    places=lambda o: o.players,
    party=True,
    client_bots=True,
)
