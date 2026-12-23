"""Canasta's own routes: creating a table and moving. Joining, the view and seat resets are
every table game's (`/api/games/...`)."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends
from fastapi.openapi.models import Example

from app.games.canasta.schemas import CanastaCreate, CanastaPlay, CanastaView
from app.games.canasta.session import CanastaSession
from app.games.platform import as_kind
from app.games.schemas import GameCreated
from app.ratelimit import client_key, rate_limited
from app.routers.games import SeatToken, create_game, run_game

router = APIRouter(prefix="/canasta", tags=["canasta"])

CREATE_EXAMPLES: dict[str, Example] = {
    "parejas": {
        "summary": "Two against two, you and a bot against two bots",
        "value": {
            "format": "parejas",
            "seats": [
                {"kind": "human", "name": "Ana"},
                {"kind": "bot", "level": "normal"},
                {"kind": "bot", "level": "dificil"},
                {"kind": "bot", "level": "normal"},
            ],
        },
    },
    "mano_a_mano": {
        "summary": "One against one, to 1500",
        "value": {
            "format": "mano_a_mano",
            "target": 1500,
            "seats": [{"kind": "human"}, {"kind": "bot", "level": "facil"}],
        },
    },
}

PLAY_EXAMPLES: dict[str, Example] = {
    "robar": {"summary": "Draw from the mazo", "value": {"kind": "robar"}},
    "levantar": {
        "summary": "Take the pozo, whose top card is a king, with two kings of the hand",
        "value": {
            "kind": "levantar",
            "lays": [
                {
                    "number": 13,
                    "cards": [
                        {"number": 13, "suit": "spade"},
                        {"number": 13, "suit": "heart"},
                    ],
                }
            ],
        },
    },
    "bajar": {
        "summary": "Put two nines and a joker down",
        "value": {
            "kind": "bajar",
            "lays": [
                {
                    "number": 9,
                    "cards": [
                        {"number": 9, "suit": "club"},
                        {"number": 9, "suit": "heart"},
                        {"number": 1, "suit": "joker"},
                    ],
                }
            ],
        },
    },
    "tirar": {
        "summary": "Throw the 4 of clubs",
        "value": {"kind": "tirar", "card": {"number": 4, "suit": "club"}},
    },
    "cortar": {"summary": "Put everything down and end the hand", "value": {"kind": "cortar"}},
}


@router.post(
    "",
    status_code=201,
    dependencies=[rate_limited("games")],
    summary="Create a canasta game",
    responses={
        429: {"description": "Too many requests, or this address has 3 games open"},
        503: {"description": "Too many games running"},
    },
)
def new_game(
    body: Annotated[CanastaCreate, Body(openapi_examples=CREATE_EXAMPLES)],
    creator: Annotated[str, Depends(client_key)],
) -> GameCreated:
    """A new canasta partida: its `format` (`parejas` 2 v 2 with partners across,
    `mano_a_mano`, or `tres` alone), the `target` (1500, 3000 or 5000) and one entry per seat
    (bots with a `level`: `facil`, `normal`, `dificil`). Human seats are taken with
    `POST /api/games/{game_id}/join`; the partida starts once all of them are."""
    return create_game(body, creator)


@router.post(
    "/{game_id}/play",
    summary="Take cards, put them down, throw one or cut",
    responses={400: {"description": "Not your turn, or not a legal move"}},
)
def play(
    game_id: str,
    body: Annotated[CanastaPlay, Body(openapi_examples=PLAY_EXAMPLES)],
    token: SeatToken,
) -> CanastaView:
    """A turn is several moves: `robar` or `levantar` first, then any number of `bajar`, and
    `tirar` to end it, or `cortar`. The view's `phase` says which it is, `takes` the ways to
    take the pozo and `way_out` how the hand would go down whole. In parejas, `preguntar`
    asks the partner whether to cut and `responder` answers. Answers with the table after the
    move and the bots after it. Another game's table is 404 here."""
    return run_game(game_id, lambda g: as_kind(g, CanastaSession).play(token, body), body.since)
