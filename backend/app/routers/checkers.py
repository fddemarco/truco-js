"""Checkers' own routes: creating a table and moving (a piece, or huffing one). Joining, the
view and seat resets are every table game's (`/api/games/...`)."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends
from fastapi.openapi.models import Example

from app.games.checkers.schemas import CheckersCreate, CheckersPlay, CheckersView
from app.games.checkers.session import CheckersSession
from app.games.platform import as_kind
from app.games.schemas import GameCreated
from app.ratelimit import client_key, rate_limited
from app.routers.games import SeatToken, create_game, run_game

router = APIRouter(prefix="/checkers", tags=["checkers"])

CREATE_EXAMPLES: dict[str, Example] = {
    "bot": {
        "summary": "Against a bot",
        "value": {"seats": [{"kind": "human", "name": "Ana"}, {"kind": "bot", "level": "normal"}]},
    },
    "people": {
        "summary": "Two people, with huff",
        "value": {"capture": "huff", "seats": [{"kind": "human"}, {"kind": "human"}]},
    },
}

PLAY_EXAMPLES: dict[str, Example] = {
    "play": {"summary": "From c3 to d4", "value": {"kind": "play", "path": [42, 35]}},
    "capture": {
        "summary": "From c3, taking two: over d4 to e5 and over f6 to g7",
        "value": {"kind": "play", "path": [42, 28, 14]},
    },
    "huff": {
        "summary": "Huff the piece at d4, which didn't take",
        "value": {"kind": "huff", "cell": 35},
    },
}


@router.post(
    "",
    status_code=201,
    dependencies=[rate_limited("games")],
    summary="Create a checkers game",
    responses={
        429: {"description": "Too many requests, or this address has 3 games open"},
        503: {"description": "Too many games running"},
    },
)
def new_game(
    body: Annotated[CheckersCreate, Body(openapi_examples=CREATE_EXAMPLES)],
    creator: Annotated[str, Depends(client_key)],
) -> GameCreated:
    """A new match: two seats (bots with a `level`: `easy`, `normal`, `hard`) and `capture`,
    what happens to who doesn't take when they could (`mandatory`: it isn't allowed; `huff`:
    the rival may huff the piece). Human seats are taken with
    `POST /api/games/{game_id}/join`; the match starts once all of them are, and who has the
    white pieces is drawn."""
    return create_game(body, creator)


@router.post(
    "/{game_id}/play",
    summary="Move a piece, or huff one",
    responses={400: {"description": "Not a legal move now"}},
)
def play(
    game_id: str,
    body: Annotated[CheckersPlay, Body(openapi_examples=PLAY_EXAMPLES)],
    token: SeatToken,
) -> CheckersView:
    """`play`: a piece goes along `path`, where it is and every cell it lands on: one of the
    view's `moves`. `huff`: take off the rival's piece at `cell`, one of the view's
    `huffable`; it is still your turn to move. A cell is a number, row by row, as the white
    player sees the board: 0 is a8, 42 is c3, 63 is h1. Another game's table is 404 here."""
    return run_game(game_id, lambda g: as_kind(g, CheckersSession).play(token, body), body.since)
