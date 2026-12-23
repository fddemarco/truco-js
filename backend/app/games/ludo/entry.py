"""Registers ludo (`app/games/entry.py`)."""

from app.games.entry import GameEntry
from app.games.ludo.schemas import LudoCreate, LudoPlay, LudoRoomOptions, LudoSeatSetup, LudoView
from app.games.ludo.session import LudoSession, config, seats

ENTRY = GameEntry(
    id="ludo",
    about="Ludo: create a partida and move (roll the die or move a token).",
    options=LudoRoomOptions,
    create=LudoCreate,
    seat=LudoSeatSetup,
    play=LudoPlay,
    view=LudoView,
    session=LudoSession,
    config=config,
    seats=seats,
    places=lambda o: o.players,
)
