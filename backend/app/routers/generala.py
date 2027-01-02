"""Generala's own routes: creating a table and moving (rolling the dice, writing a box). Joining,
the view and seat resets are every table game's (`/api/games/...`)."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends
from fastapi.openapi.models import Example

from app.games.generala.schemas import GeneralaCreate, GeneralaPlay, GeneralaView
from app.games.generala.session import GeneralaSession
from app.games.platform import as_kind
from app.games.schemas import GameCreated
from app.ratelimit import client_key, rate_limited
from app.routers.games import SeatToken, create_game, run_game

router = APIRouter(prefix="/generala", tags=["generala"])

CREATE_EXAMPLES: dict[str, Example] = {
    "bot": {
        "summary": "Against a bot",
        "value": {"seats": [{"kind": "human", "name": "Ana"}, {"kind": "bot", "level": "normal"}]},
    },
    "people": {
        "summary": "Three people, without the double generala",
        "value": {
            "double": False,
            "seats": [{"kind": "human"}, {"kind": "human"}, {"kind": "human"}],
        },
    },
}

PLAY_EXAMPLES: dict[str, Example] = {
    "first": {"summary": "The turn's first roll, all five dice", "value": {"kind": "roll"}},
    "roll": {
        "summary": "Keep the first, second and fifth dice and roll the other two",
        "value": {"kind": "roll", "keep": [0, 1, 4]},
    },
    "write": {
        "summary": "Write the dice in the full's box",
        "value": {"kind": "write", "box": "full"},
    },
}


@router.post(
    "",
    status_code=201,
    dependencies=[rate_limited("games")],
    summary="Create a generala game",
    responses={
        429: {"description": "Too many requests, or this address has 3 games open"},
        503: {"description": "Too many games running"},
    },
)
def new_game(
    body: Annotated[GeneralaCreate, Body(openapi_examples=CREATE_EXAMPLES)],
    creator: Annotated[str, Depends(client_key)],
) -> GameCreated:
    """A new match: 2 to 6 seats (bots with a `level`: `easy`, `normal`, `hard`) and
    `double`, whether the sheet has the double generala. Human seats are taken with
    `POST /api/games/{game_id}/join`; the match starts once all of them are."""
    return create_game(body, creator)


@router.post(
    "/{game_id}/play",
    summary="Roll the dice or write a box",
    responses={400: {"description": "Not a legal move now"}},
)
def play(
    game_id: str,
    body: Annotated[GeneralaPlay, Body(openapi_examples=PLAY_EXAMPLES)],
    token: SeatToken,
) -> GeneralaView:
    """`roll`: roll, keeping the dice at the indexes in `keep` (0 to 4); the server decides the
    numbers, which come back in `dice`. Three rolls a turn at most. `write`: write the dice in
    `box`, one of the keys of the view's `worth`, and end the turn. Another game's table is 404
    here."""
    return run_game(game_id, lambda g: as_kind(g, GeneralaSession).play(token, body), body.since)
