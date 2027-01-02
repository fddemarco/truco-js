"""Steal the house's own routes: creating a table and playing a card. Joining, the view and seat
resets are every table game's (`/api/games/...`)."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends
from fastapi.openapi.models import Example

from app.games.house.schemas import HouseCreate, HousePlay, HouseView
from app.games.house.session import HouseSession
from app.games.platform import as_kind
from app.games.schemas import GameCreated
from app.ratelimit import client_key, rate_limited
from app.routers.games import SeatToken, create_game, run_game

router = APIRouter(prefix="/house", tags=["house"])

CREATE_EXAMPLES: dict[str, Example] = {
    "bot": {
        "summary": "Against a bot, one hand",
        "value": {"seats": [{"kind": "human", "name": "Ana"}, {"kind": "bot", "level": "easy"}]},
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
    "take": {
        "summary": "Take the sevens on the table with a seven",
        "value": {"kind": "take", "card": {"number": 7, "suit": "coin"}},
    },
    "steal": {
        "summary": "Steal seat 1's house, which shows a king",
        "value": {"kind": "steal", "card": {"number": 12, "suit": "cup"}, "target": 1},
    },
    "add": {
        "summary": "Put a card on your own house",
        "value": {"kind": "add", "card": {"number": 4, "suit": "club"}},
    },
    "discard": {
        "summary": "Leave a card on the table",
        "value": {"kind": "discard", "card": {"number": 1, "suit": "sword"}},
    },
}


@router.post(
    "",
    status_code=201,
    dependencies=[rate_limited("games")],
    summary="Create a steal the house game",
    responses={
        429: {"description": "Too many requests, or this address has 3 games open"},
        503: {"description": "Too many games running"},
    },
)
def new_game(
    body: Annotated[HouseCreate, Body(openapi_examples=CREATE_EXAMPLES)],
    creator: Annotated[str, Depends(client_key)],
) -> GameCreated:
    """A new steal the house match: 2 to 4 seats (bots with a `level`: `easy`, `normal`,
    `hard`) and the `target`, the hands someone has to win (1, 2 or 3). Human seats are
    taken with `POST /api/games/{game_id}/join`; the match starts once all of them are."""
    return create_game(body, creator)


@router.post(
    "/{game_id}/play",
    summary="Play a card",
    responses={400: {"description": "Not your turn, or not a legal move"}},
)
def play(
    game_id: str,
    body: Annotated[HousePlay, Body(openapi_examples=PLAY_EXAMPLES)],
    token: SeatToken,
) -> HouseView:
    """Play `card` from your hand to take the table's cards of its number (`take`), a
    house that shows its number (`steal`, with the `target` seat), to put it on your own
    house (`add`) or, only when none of your cards can do any of that, to leave it on the
    table (`discard`). The view's `moves` are the legal ones. Answers with the table after the
    move and the bots after it. Another game's table is 404 here."""
    return run_game(game_id, lambda g: as_kind(g, HouseSession).play(token, body), body.since)
