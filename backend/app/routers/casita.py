"""Casita robada's own routes: creating a table and playing a card. Joining, the view and seat
resets are every table game's (`/api/games/...`)."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends
from fastapi.openapi.models import Example

from app.games.casita.schemas import CasitaCreate, CasitaPlay, CasitaView
from app.games.casita.session import CasitaSession
from app.games.platform import as_kind
from app.games.schemas import GameCreated
from app.ratelimit import client_key, rate_limited
from app.routers.games import SeatToken, create_game, run_game

router = APIRouter(prefix="/casita", tags=["casita"])

CREATE_EXAMPLES: dict[str, Example] = {
    "bot": {
        "summary": "Against a bot, one hand",
        "value": {"seats": [{"kind": "human", "name": "Ana"}, {"kind": "bot", "level": "facil"}]},
    },
    "people": {
        "summary": "Three people, the first to win two hands",
        "value": {
            "target": 2,
            "seats": [{"kind": "human"}, {"kind": "human"}, {"kind": "human"}],
        },
    },
}

PLAY_EXAMPLES: dict[str, Example] = {
    "levantar": {
        "summary": "Take the sevens on the table with a siete",
        "value": {"kind": "levantar", "card": {"number": 7, "suit": "oro"}},
    },
    "robar": {
        "summary": "Steal seat 1's casita, which shows a rey",
        "value": {"kind": "robar", "card": {"number": 12, "suit": "copa"}, "target": 1},
    },
    "agregar": {
        "summary": "Put a card on your own casita",
        "value": {"kind": "agregar", "card": {"number": 4, "suit": "basto"}},
    },
    "tirar": {
        "summary": "Leave a card on the table",
        "value": {"kind": "tirar", "card": {"number": 1, "suit": "espada"}},
    },
}


@router.post(
    "",
    status_code=201,
    dependencies=[rate_limited("games")],
    summary="Create a casita robada game",
    responses={
        429: {"description": "Too many requests, or this address has 3 games open"},
        503: {"description": "Too many games running"},
    },
)
def new_game(
    body: Annotated[CasitaCreate, Body(openapi_examples=CREATE_EXAMPLES)],
    creator: Annotated[str, Depends(client_key)],
) -> GameCreated:
    """A new casita robada partida: 2 to 4 seats (bots with a `level`: `facil`, `normal`,
    `dificil`) and the `target`, the hands someone has to win (1, 2 or 3). Human seats are
    taken with `POST /api/games/{game_id}/join`; the partida starts once all of them are."""
    return create_game(body, creator)


@router.post(
    "/{game_id}/play",
    summary="Play a card",
    responses={400: {"description": "Not your turn, or not a legal move"}},
)
def play(
    game_id: str,
    body: Annotated[CasitaPlay, Body(openapi_examples=PLAY_EXAMPLES)],
    token: SeatToken,
) -> CasitaView:
    """Play `card` from your hand to take the table's cards of its number (`levantar`), a
    casita that shows its number (`robar`, with the `target` seat), to put it on your own
    casita (`agregar`) or, only when none of your cards can do any of that, to leave it on the
    table (`tirar`). The view's `moves` are the legal ones. Answers with the table after the
    move and the bots after it. Another game's table is 404 here."""
    return run_game(game_id, lambda g: as_kind(g, CasitaSession).play(token, body), body.since)
