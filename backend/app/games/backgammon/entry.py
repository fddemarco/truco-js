"""Registers Backgammon (`app/games/entry.py`)."""

from app.backgammon.game import PLAYERS
from app.games.backgammon.schemas import (
    BackgammonCreate,
    BackgammonOptions,
    BackgammonPlay,
    BackgammonSeatSetup,
    BackgammonView,
)
from app.games.backgammon.session import BackgammonSession, config, seats
from app.games.entry import GameEntry

ENTRY = GameEntry(
    id="backgammon",
    about="Backgammon: create a partido and play (roll, move, and the doubling cube).",
    options=BackgammonOptions,
    create=BackgammonCreate,
    seat=BackgammonSeatSetup,
    play=BackgammonPlay,
    view=BackgammonView,
    session=BackgammonSession,
    config=config,
    seats=seats,
    places=lambda o: PLAYERS,
)
