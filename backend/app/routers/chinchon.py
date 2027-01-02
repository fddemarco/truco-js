"""Chinchón's own routes: creating a table and a move (draw, throw or cut). Joining, the view
and seat resets are every table game's (`/api/games/...`)."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends
from fastapi.openapi.models import Example

from app.games.chinchon.schemas import ChinchonCreate, ChinchonPlay, ChinchonView
from app.games.chinchon.session import ChinchonSession
from app.games.platform import as_kind
from app.games.schemas import GameCreated
from app.ratelimit import client_key, rate_limited
from app.routers.games import SeatToken, create_game, run_game

router = APIRouter(prefix="/chinchon", tags=["chinchon"])

CREATE_EXAMPLES: dict[str, Example] = {
    "four": {
        "summary": "You against three bots, 50 cards, to 100",
        "value": {
            "seats": [
                {"kind": "human", "name": "Ana"},
                {"kind": "bot", "level": "normal"},
                {"kind": "bot", "level": "hard"},
                {"kind": "bot", "level": "easy"},
            ],
        },
    },
    "two": {
        "summary": "One against one, 40 cards, 101, with rejoin",
        "value": {
            "seats": [{"kind": "human"}, {"kind": "human"}],
            "deck": 40,
            "limit": 101,
            "rejoin": True,
        },
    },
}

PLAY_EXAMPLES: dict[str, Example] = {
    "draw": {
        "summary": "Take the pile's top card",
        "value": {"kind": "draw", "source": "pile"},
    },
    "throw": {
        "summary": "Throw a card to the pile",
        "value": {"kind": "discard", "card": {"number": 12, "suit": "sword"}},
    },
    "cut": {
        "summary": "Cut, putting a card face down",
        "value": {"kind": "cut", "card": {"number": 3, "suit": "coin"}},
    },
}


@router.post(
    "",
    status_code=201,
    dependencies=[rate_limited("games")],
    summary="Create a chinchón game",
    responses={
        429: {"description": "Too many requests, or this address has 3 games open"},
        503: {"description": "Too many games running"},
    },
)
def new_game(
    body: Annotated[ChinchonCreate, Body(openapi_examples=CREATE_EXAMPLES)],
    creator: Annotated[str, Depends(client_key)],
) -> GameCreated:
    """A new chinchón match for 2 to 4 players, one entry per seat (bots with a `level`:
    `easy`, `normal`, `hard`), with its options: the `deck` (50 with two jokers, 48 or
    40), the `limit` (100 or 101), `minus_ten` and `rejoin`. Human seats are taken with
    `POST /api/games/{game_id}/join`; the match starts once all of them are."""
    return create_game(body, creator)


@router.post(
    "/{game_id}/play",
    summary="Draw, throw or cut",
    responses={400: {"description": "Not your turn, or not a legal move"}},
)
def play(
    game_id: str,
    body: Annotated[ChinchonPlay, Body(openapi_examples=PLAY_EXAMPLES)],
    token: SeatToken,
) -> ChinchonView:
    """On your turn, `draw` from the `stock` or the `pile`, then `discard` a card to the pile
    (not a joker, nor the card just taken from the pile) or `cut` putting a card face
    down, when what is left out of your melds adds up to 5 or less. The view's `moves` are
    the legal ones (a cut's with the points it leaves). Answers with the table after the move
    and the bots after it. Another game's table is 404 here."""
    return run_game(game_id, lambda g: as_kind(g, ChinchonSession).play(token, body), body.since)
