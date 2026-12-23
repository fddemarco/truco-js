"""Registers Generala (`app/games/entry.py`)."""

from app.games.entry import GameEntry
from app.games.generala.schemas import (
    GeneralaCreate,
    GeneralaPlay,
    GeneralaRoomOptions,
    GeneralaSeatSetup,
    GeneralaView,
)
from app.games.generala.session import GeneralaSession, config, seats

ENTRY = GameEntry(
    id="generala",
    about=("Generala: create a partida and move (roll the dice or write a box)."),
    options=GeneralaRoomOptions,
    create=GeneralaCreate,
    seat=GeneralaSeatSetup,
    play=GeneralaPlay,
    view=GeneralaView,
    session=GeneralaSession,
    config=config,
    seats=seats,
    places=lambda o: o.players,
)
