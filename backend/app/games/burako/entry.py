"""Registers Burako (`app/games/entry.py`)."""

from app.games.burako.schemas import (
    BurakoCreate,
    BurakoOptions,
    BurakoPlay,
    BurakoSeatSetup,
    BurakoView,
)
from app.games.burako.session import BurakoSession, config, seats
from app.games.entry import GameEntry

ENTRY = GameEntry(
    id="burako",
    about=(
        "Burako: create a partida and move (draw a tile or take the pozo, put juegos down, "
        "throw a tile)."
    ),
    options=BurakoOptions,
    create=BurakoCreate,
    seat=BurakoSeatSetup,
    play=BurakoPlay,
    view=BurakoView,
    session=BurakoSession,
    config=config,
    seats=seats,
    places=lambda o: config(o).players,
    teams=lambda o: config(o).pairs,
)
