"""Registers Conga (`app/games/entry.py`)."""

from app.games.chinchon.schemas import ChinchonPlay, ChinchonView
from app.games.conga.schemas import (
    CongaCreate,
    CongaRoomOptions,
    CongaSeatSetup,
)
from app.games.conga.session import CongaSession, config, seats
from app.games.entry import GameEntry

ENTRY = GameEntry(
    id="conga",
    about=("Conga, chinchón's sibling: create a partida and move (draw, throw or cut)."),
    options=CongaRoomOptions,
    create=CongaCreate,
    seat=CongaSeatSetup,
    play=ChinchonPlay,
    view=ChinchonView,
    session=CongaSession,
    config=config,
    seats=seats,
    places=lambda o: o.players,
)
