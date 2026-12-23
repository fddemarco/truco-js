"""Registers Casita robada (`app/games/entry.py`)."""

from app.games.casita.schemas import (
    CasitaCreate,
    CasitaPlay,
    CasitaRoomOptions,
    CasitaSeatSetup,
    CasitaView,
)
from app.games.casita.session import CasitaSession, config, seats
from app.games.entry import GameEntry

ENTRY = GameEntry(
    id="casita",
    about=("Casita robada: create a partida and play a card."),
    options=CasitaRoomOptions,
    create=CasitaCreate,
    seat=CasitaSeatSetup,
    play=CasitaPlay,
    view=CasitaView,
    session=CasitaSession,
    config=config,
    seats=seats,
    places=lambda o: o.players,
)
