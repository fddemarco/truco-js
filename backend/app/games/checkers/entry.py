"""Registers Checkers (`app/games/entry.py`)."""

from app.checkers.game import PLAYERS
from app.games.checkers.schemas import (
    CheckersCreate,
    CheckersOptions,
    CheckersPlay,
    CheckersSeatSetup,
    CheckersView,
)
from app.games.checkers.session import CheckersSession, config, seats
from app.games.entry import GameEntry

ENTRY = GameEntry(
    id="checkers",
    about="Checkers: create a match and move (move a piece, or huff one that didn't take).",
    options=CheckersOptions,
    create=CheckersCreate,
    seat=CheckersSeatSetup,
    play=CheckersPlay,
    view=CheckersView,
    session=CheckersSession,
    config=config,
    seats=seats,
    places=lambda o: PLAYERS,
)
