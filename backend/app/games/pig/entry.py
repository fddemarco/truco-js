"""Registers Pig (`app/games/entry.py`)."""

from app.games.entry import GameEntry
from app.games.pig.schemas import (
    PigCreate,
    PigPlay,
    PigRoomOptions,
    PigSeatSetup,
    PigView,
)
from app.games.pig.session import PigSession, config, seats

ENTRY = GameEntry(
    id="pig",
    about=("Pig: create a match and move (pass a card or put the hand down)."),
    options=PigRoomOptions,
    create=PigCreate,
    seat=PigSeatSetup,
    play=PigPlay,
    view=PigView,
    session=PigSession,
    config=config,
    seats=seats,
    places=lambda o: o.players,
)
