"""Burako's own routes: creating a table and moving. Joining, the view and seat resets are
every table game's (`/api/games/...`)."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends
from fastapi.openapi.models import Example

from app.games.burako.schemas import BurakoCreate, BurakoPlay, BurakoView
from app.games.burako.session import BurakoSession
from app.games.platform import as_kind
from app.games.schemas import GameCreated
from app.ratelimit import client_key, rate_limited
from app.routers.games import SeatToken, create_game, run_game

router = APIRouter(prefix="/burako", tags=["burako"])

CREATE_EXAMPLES: dict[str, Example] = {
    "pairs": {
        "summary": "Two against two, you and a bot against two bots",
        "value": {
            "format": "pairs",
            "seats": [
                {"kind": "human", "name": "Ana"},
                {"kind": "bot", "level": "normal"},
                {"kind": "bot", "level": "hard"},
                {"kind": "bot", "level": "normal"},
            ],
        },
    },
    "heads_up": {
        "summary": "One against one, to 1500",
        "value": {
            "format": "heads_up",
            "target": 1500,
            "seats": [{"kind": "human"}, {"kind": "bot", "level": "easy"}],
        },
    },
}

PLAY_EXAMPLES: dict[str, Example] = {
    "draw": {"summary": "Draw from the stock", "value": {"kind": "draw"}},
    "take": {"summary": "Take the whole pile", "value": {"kind": "take"}},
    "swap": {
        "summary": "Change the first tile of the hand for another",
        "value": {"kind": "swap"},
    },
    "lay": {
        "summary": "Put a red 5, a joker and a red 7 down as a run",
        "value": {
            "kind": "lay",
            "lays": [
                {
                    "tiles": [
                        {"number": 5, "suit": "red"},
                        {"number": 0, "suit": "joker"},
                        {"number": 7, "suit": "red"},
                    ]
                }
            ],
        },
    },
    "add": {
        "summary": "Add a blue 9 to the side's first meld",
        "value": {
            "kind": "lay",
            "lays": [{"meld": 0, "tiles": [{"number": 9, "suit": "blue"}]}],
        },
    },
    "discard": {
        "summary": "Throw the black 4",
        "value": {"kind": "discard", "tile": {"number": 4, "suit": "black"}},
    },
}


@router.post(
    "",
    status_code=201,
    dependencies=[rate_limited("games")],
    summary="Create a burako game",
    responses={
        429: {"description": "Too many requests, or this address has 3 games open"},
        503: {"description": "Too many games running"},
    },
)
def new_game(
    body: Annotated[BurakoCreate, Body(openapi_examples=CREATE_EXAMPLES)],
    creator: Annotated[str, Depends(client_key)],
) -> GameCreated:
    """A new burako match: its `format` (`pairs` 2 v 2 with partners across, or
    `heads_up`), the `target` (3000, 2000 or 1500) and one entry per seat (bots with a
    `level`: `easy`, `normal`, `hard`). Human seats are taken with
    `POST /api/games/{game_id}/join`; the match starts once all of them are."""
    return create_game(body, creator)


@router.post(
    "/{game_id}/play",
    summary="Take tiles, put them down or throw one",
    responses={400: {"description": "Not your turn, or not a legal move"}},
)
def play(
    game_id: str,
    body: Annotated[BurakoPlay, Body(openapi_examples=PLAY_EXAMPLES)],
    token: SeatToken,
) -> BurakoView:
    """A turn is several moves: `draw` or `take` first, then any number of `lay`, and
    `discard` to end it. The view's `phase` says which it is. Running out of tiles takes the
    side's pot, or closes the hand when it was taken already. Answers with the table after
    the move and the bots after it. Another game's table is 404 here."""
    return run_game(game_id, lambda g: as_kind(g, BurakoSession).play(token, body), body.since)
