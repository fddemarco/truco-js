"""Registers No-limit Texas hold'em with play chips (`app/games/entry.py`)."""

from app.games.entry import GameEntry
from app.games.poker.schemas import (
    PokerCreate,
    PokerPlay,
    PokerRoomOptions,
    PokerSeatSetup,
    PokerView,
)
from app.games.poker.session import PokerSession, config, seats

ENTRY = GameEntry(
    id="poker",
    about=(
        "No-limit Texas hold'em with play chips: create a partida and move (fold, "
        "check, call, bet or raise)."
    ),
    options=PokerRoomOptions,
    create=PokerCreate,
    seat=PokerSeatSetup,
    play=PokerPlay,
    view=PokerView,
    session=PokerSession,
    config=config,
    seats=seats,
    places=lambda o: o.players,
)
