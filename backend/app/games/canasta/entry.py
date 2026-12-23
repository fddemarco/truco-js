"""Registers Canasta (`app/games/entry.py`)."""

from app.games.canasta.schemas import (
    CanastaCreate,
    CanastaOptions,
    CanastaPlay,
    CanastaSeatSetup,
    CanastaView,
)
from app.games.canasta.session import CanastaSession, config, seats
from app.games.entry import GameEntry

ENTRY = GameEntry(
    id="canasta",
    about=(
        "Canasta: create a partida and move (draw or take the pozo, put cards down, "
        "throw one, cut)."
    ),
    options=CanastaOptions,
    create=CanastaCreate,
    seat=CanastaSeatSetup,
    play=CanastaPlay,
    view=CanastaView,
    session=CanastaSession,
    config=config,
    seats=seats,
    places=lambda o: config(o).players,
    teams=lambda o: config(o).pairs,
)
