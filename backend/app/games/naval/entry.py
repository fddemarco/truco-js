"""Registers Batalla naval (`app/games/entry.py`)."""

from app.games.entry import GameEntry
from app.games.naval.schemas import (
    NavalCreate,
    NavalOptions,
    NavalPlay,
    NavalSeatSetup,
    NavalView,
)
from app.games.naval.session import NavalSession, config, seats
from app.naval.game import PLAYERS

ENTRY = GameEntry(
    id="naval",
    about=("Batalla naval: create a partida and move (place the ships or shoot)."),
    options=NavalOptions,
    create=NavalCreate,
    seat=NavalSeatSetup,
    play=NavalPlay,
    view=NavalView,
    session=NavalSession,
    config=config,
    seats=seats,
    places=lambda o: PLAYERS,
)
