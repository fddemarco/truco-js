"""Registers Escoba de 15 (`app/games/entry.py`)."""

from typing import Any

from app.escoba.game import EscobaFormat
from app.games.entry import GameEntry
from app.games.escoba.schemas import (
    EscobaCreate,
    EscobaOptions,
    EscobaPlay,
    EscobaSeatSetup,
    EscobaView,
)
from app.games.escoba.session import EscobaSession, config, seats
from app.games.platform import TableGame, as_kind


class EscobaEntry(GameEntry):
    def move(self, game: TableGame[Any], token: str, move: EscobaPlay) -> EscobaView:
        return as_kind(game, EscobaSession).play(token, move.card, move.take, move.since)


ENTRY = EscobaEntry(
    id="escoba",
    about=("Escoba de 15: create a partida and play a card."),
    options=EscobaOptions,
    create=EscobaCreate,
    seat=EscobaSeatSetup,
    play=EscobaPlay,
    view=EscobaView,
    session=EscobaSession,
    config=config,
    seats=seats,
    places=lambda o: config(o).players,
    teams=lambda o: o.format == EscobaFormat.PAREJAS,
    party=True,
    client_bots=True,
)
