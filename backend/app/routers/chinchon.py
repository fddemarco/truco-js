"""Chinchón's own routes: creating a table and a move (draw, throw or cut). Joining, the view
and seat resets are every table game's (`/api/games/...`)."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends, HTTPException
from fastapi.openapi.models import Example

from app.games import registry
from app.games.chinchon.schemas import ChinchonCreate, ChinchonPlay, ChinchonView
from app.games.chinchon.session import ChinchonSession, config, seats
from app.games.platform import GameError, as_kind
from app.games.schemas import GameCreated
from app.ratelimit import client_key, rate_limited
from app.routers.games import SeatToken, run_game

router = APIRouter(prefix="/chinchon", tags=["chinchon"])

CREATE_EXAMPLES: dict[str, Example] = {
    "four": {
        "summary": "You against three bots, 50 cards, to 100",
        "value": {
            "seats": [
                {"kind": "human", "name": "Ana"},
                {"kind": "bot", "level": "normal"},
                {"kind": "bot", "level": "dificil"},
                {"kind": "bot", "level": "facil"},
            ],
        },
    },
    "two": {
        "summary": "One against one, 40 cards, 101, with reenganche",
        "value": {
            "seats": [{"kind": "human"}, {"kind": "human"}],
            "deck": 40,
            "limit": 101,
            "reenganche": True,
        },
    },
}

PLAY_EXAMPLES: dict[str, Example] = {
    "draw": {
        "summary": "Take the pozo's top card",
        "value": {"kind": "robar", "source": "pozo"},
    },
    "throw": {
        "summary": "Throw a card to the pozo",
        "value": {"kind": "tirar", "card": {"number": 12, "suit": "espada"}},
    },
    "cut": {
        "summary": "Cut, putting a card face down",
        "value": {"kind": "cortar", "card": {"number": 3, "suit": "oro"}},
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
    """A new chinchón partida for 2 to 4 players, one entry per seat (bots with a `level`:
    `facil`, `normal`, `dificil`), with its options: the `deck` (50 with two comodines, 48 or
    40), the `limit` (100 or 101), `menos_diez` and `reenganche`. Human seats are taken with
    `POST /api/games/{game_id}/join`; the partida starts once all of them are."""
    try:
        rules = config(body)
        table = seats(body)
        game = registry.create(
            lambda game_id: ChinchonSession(
                game_id,
                rules,
                table,
                speed=body.speed,
                assisted=body.assisted,
                party=body.party.setup() if body.party else None,
            ),
            creator=creator,
        )
    except registry.Full as e:
        raise HTTPException(503, str(e)) from e
    except registry.TooMany as e:
        raise HTTPException(429, str(e)) from e
    except (GameError, ValueError) as e:
        raise HTTPException(422, str(e)) from e
    tokens = {i: s.token for i, s in enumerate(game.seats) if s.client_bot and s.token}
    return GameCreated(id=game.id, host_token=game.host_token, bot_tokens=tokens)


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
    """On your turn, `robar` from the `mazo` or the `pozo`, then `tirar` a card to the pozo
    (not a comodín, nor the card just taken from the pozo) or `cortar` putting a card face
    down, when what is left out of your juegos adds up to 5 or less. The view's `moves` are
    the legal ones (a cut's with the points it leaves). Answers with the table after the move
    and the bots after it. Another game's table is 404 here."""
    return run_game(game_id, lambda g: as_kind(g, ChinchonSession).play(token, body), body.since)
