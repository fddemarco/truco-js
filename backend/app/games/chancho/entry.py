"""Registers Chancho va (`app/games/entry.py`)."""

from app.games.chancho.schemas import (
    ChanchoCreate,
    ChanchoPlay,
    ChanchoRoomOptions,
    ChanchoSeatSetup,
    ChanchoView,
)
from app.games.chancho.session import ChanchoSession, config, seats
from app.games.entry import GameEntry

ENTRY = GameEntry(
    id="chancho",
    about=("Chancho va: create a partida and move (pass a card or put the hand down)."),
    options=ChanchoRoomOptions,
    create=ChanchoCreate,
    seat=ChanchoSeatSetup,
    play=ChanchoPlay,
    view=ChanchoView,
    session=ChanchoSession,
    config=config,
    seats=seats,
    places=lambda o: o.players,
)
