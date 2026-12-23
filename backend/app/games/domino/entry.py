"""Registers Dominó (`app/games/entry.py`)."""

from app.games.domino.schemas import (
    DominoCreate,
    DominoOptions,
    DominoPlay,
    DominoSeatSetup,
    DominoView,
)
from app.games.domino.session import DominoSession, config, seats
from app.games.entry import GameEntry

ENTRY = GameEntry(
    id="domino",
    about=("Dominó: create a partida and move (play a tile or draw one)."),
    options=DominoOptions,
    create=DominoCreate,
    seat=DominoSeatSetup,
    play=DominoPlay,
    view=DominoView,
    session=DominoSession,
    config=config,
    seats=seats,
    places=lambda o: config(o).players,
    teams=lambda o: config(o).pairs,
)
