"""Registers Damas (`app/games/entry.py`)."""

from app.damas.game import PLAYERS
from app.games.damas.schemas import (
    DamasCreate,
    DamasOptions,
    DamasPlay,
    DamasSeatSetup,
    DamasView,
)
from app.games.damas.session import DamasSession, config, seats
from app.games.entry import GameEntry

ENTRY = GameEntry(
    id="damas",
    about="Damas: create a partida and move (move a piece, or blow off one that didn't take).",
    options=DamasOptions,
    create=DamasCreate,
    seat=DamasSeatSetup,
    play=DamasPlay,
    view=DamasView,
    session=DamasSession,
    config=config,
    seats=seats,
    places=lambda o: PLAYERS,
)
