"""Registers The word game (`app/games/entry.py`)."""

from app.games.entry import GameEntry
from app.games.palabras.schemas import (
    PalabrasCreate,
    PalabrasPlay,
    PalabrasRoomOptions,
    PalabrasSeatSetup,
    PalabrasView,
)
from app.games.palabras.session import PalabrasSession, config, seats

ENTRY = GameEntry(
    id="palabras",
    about=(
        "The word game: create a partida in Spanish or English and move (play a "
        "word, change tiles or pass)."
    ),
    options=PalabrasRoomOptions,
    create=PalabrasCreate,
    seat=PalabrasSeatSetup,
    play=PalabrasPlay,
    view=PalabrasView,
    session=PalabrasSession,
    config=config,
    seats=seats,
    places=lambda o: o.players,
)
