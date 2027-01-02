"""Registers The word game (`app/games/entry.py`)."""

from app.games.entry import GameEntry
from app.games.wordboard.schemas import (
    WordboardCreate,
    WordboardPlay,
    WordboardRoomOptions,
    WordboardSeatSetup,
    WordboardView,
)
from app.games.wordboard.session import WordboardSession, config, seats

ENTRY = GameEntry(
    id="wordboard",
    about=(
        "The word game: create a match in Spanish or English and move (play a "
        "word, change tiles or pass)."
    ),
    options=WordboardRoomOptions,
    create=WordboardCreate,
    seat=WordboardSeatSetup,
    play=WordboardPlay,
    view=WordboardView,
    session=WordboardSession,
    config=config,
    seats=seats,
    places=lambda o: o.players,
)
