"""The word game's own routes: creating a table and moving (a word, changing tiles, passing).
Joining, the view and seat resets are every table game's (`/api/games/...`)."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends
from fastapi.openapi.models import Example

from app.games.palabras.schemas import PalabrasCreate, PalabrasPlay, PalabrasView
from app.games.palabras.session import PalabrasSession
from app.games.platform import as_kind
from app.games.schemas import GameCreated
from app.ratelimit import client_key, rate_limited
from app.routers.games import SeatToken, create_game, run_game

router = APIRouter(prefix="/palabras", tags=["palabras"])

CREATE_EXAMPLES: dict[str, Example] = {
    "spanish": {
        "summary": "In Spanish, against a bot",
        "value": {
            "lengua": "es",
            "seats": [{"kind": "human", "name": "Ana"}, {"kind": "bot", "level": "normal"}],
        },
    },
    "english": {
        "summary": "In English, two people and a bot",
        "value": {
            "lengua": "en",
            "seats": [{"kind": "human"}, {"kind": "human"}, {"kind": "bot", "level": "facil"}],
        },
    },
}

PLAY_EXAMPLES: dict[str, Example] = {
    "jugar": {
        "summary": "Play SOL across the centre, the O with a comodín",
        "value": {
            "kind": "jugar",
            "tiles": [
                {"row": 6, "col": 5, "letter": "S"},
                {"row": 6, "col": 6, "letter": "O", "comodin": True},
                {"row": 6, "col": 7, "letter": "L"},
            ],
        },
    },
    "cambiar": {
        "summary": "Change three tiles, one of them a comodín",
        "value": {"kind": "cambiar", "letters": ["Q", "X", "?"]},
    },
    "pasar": {"summary": "Pass", "value": {"kind": "pasar"}},
}


@router.post(
    "",
    status_code=201,
    dependencies=[rate_limited("games")],
    summary="Create a word game",
    responses={
        429: {"description": "Too many requests, or this address has 3 games open"},
        503: {"description": "Too many games running"},
    },
)
def new_game(
    body: Annotated[PalabrasCreate, Body(openapi_examples=CREATE_EXAMPLES)],
    creator: Annotated[str, Depends(client_key)],
) -> GameCreated:
    """A new partida: 2 to 4 seats (bots with a `level`: `facil`, `normal`, `dificil`) and
    `lengua`, the language of the tiles and the dictionary (`es` or `en`). Human seats are taken
    with `POST /api/games/{game_id}/join`; the partida starts once all of them are."""
    return create_game(body, creator)


@router.post(
    "/{game_id}/play",
    summary="Play a word, change tiles or pass",
    responses={400: {"description": "Not a legal move now, or a word not in the dictionary"}},
)
def play(
    game_id: str,
    body: Annotated[PalabrasPlay, Body(openapi_examples=PLAY_EXAMPLES)],
    token: SeatToken,
) -> PalabrasView:
    """`jugar`: the tiles you put down and their squares (rows and columns from 0). A word that
    isn't in the dictionary is refused with 400 (`not in the dictionary: ...`) and the turn is
    still yours. `cambiar`: the letters you put back for others. Another game's table is 404
    here."""
    return run_game(game_id, lambda g: as_kind(g, PalabrasSession).play(token, body), body.since)
