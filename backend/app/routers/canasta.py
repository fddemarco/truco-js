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
    "take": {
        "summary": "Take the pile, whose top card is a king, with two kings of the hand",
        "value": {
            "kind": "take",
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
    "lay": {
        "summary": "Put two nines and a joker down",
        "value": {
            "kind": "lay",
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
    "discard": {
        "summary": "Throw the 4 of clubs",
        "value": {"kind": "discard", "card": {"number": 4, "suit": "club"}},
    },
    "cut": {"summary": "Put everything down and end the hand", "value": {"kind": "cut"}},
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
    """A new canasta match: its `format` (`pairs` 2 v 2 with partners across,
    `heads_up`, or `three` alone), the `target` (1500, 3000 or 5000) and one entry per seat
    (bots with a `level`: `easy`, `normal`, `hard`). Human seats are taken with
    `POST /api/games/{game_id}/join`; the match starts once all of them are."""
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
    """A turn is several moves: `draw` or `take` first, then any number of `lay`, and
    `discard` to end it, or `cut`. The view's `phase` says which it is, `takes` the ways to
    take the pile and `way_out` how the hand would go down whole. In pairs, `ask`
    asks the partner whether to cut and `answer` answers. Answers with the table after the
    move and the bots after it. Another game's table is 404 here."""
    return run_game(game_id, lambda g: as_kind(g, CanastaSession).play(token, body), body.since)
