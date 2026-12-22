from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException

from app.games import registry
from app.games.platform import Conflict, GameError, TableGame
from app.games.room import Room, again, started
from app.games.room_schemas import (
    RoomBots,
    RoomCreate,
    RoomJoined,
    RoomMove,
    RoomPlayer,
    RoomStarted,
    RoomView,
)
from app.games.schemas import GameOptions
from app.ratelimit import client_key, rate_limited
from app.routers.games import SeatToken, run_game

router = APIRouter(prefix="/rooms", tags=["rooms"])


def _room(game: TableGame[Any]) -> Room:
    if not isinstance(game, Room):
        raise Conflict("the game has started")
    return game


@router.post(
    "",
    status_code=201,
    dependencies=[rate_limited("games")],
    summary="Create a room",
    responses={
        429: {"description": "Too many requests, or this address has 3 games open"},
        503: {"description": "Too many games running"},
    },
)
def new_room(body: RoomCreate, creator: Annotated[str, Depends(client_key)]) -> RoomJoined:
    """A room for an online game, with its creator in it as the host. Its `id` is the game's
    too: `GET /api/games/{id}` answers a `RoomView` (`room: true`) until the host starts, then
    the game's view, for the same token. The room closes 5 minutes after it was created if
    the game hasn't started."""
    try:
        room = registry.create(
            lambda game_id: Room(game_id, body.options, body.name, body.character),
            creator=creator,
        )
    except registry.Full as e:
        raise HTTPException(503, str(e)) from e
    except registry.TooMany as e:
        raise HTTPException(429, str(e)) from e
    except GameError as e:
        raise HTTPException(422, str(e)) from e
    token = room.seats[0].token
    assert token is not None
    return RoomJoined(id=room.id, token=token)


@router.post(
    "/{game_id}/join",
    summary="Come into the room",
    responses={409: {"description": "The game has started, or 10 people are here"}},
)
def join_room(game_id: str, body: RoomPlayer) -> RoomJoined:
    """Anyone with the link: the server gives them a place, in join order."""
    token = run_game(game_id, lambda game: _room(game).enter(body.name, body.character))
    return RoomJoined(id=game_id, token=token)


@router.put("/{game_id}/options", summary="Choose what to play (host only)")
def set_options(game_id: str, body: GameOptions, token: SeatToken) -> RoomView:
    """Changing how many play keeps everyone who fits in their place."""
    return run_game(game_id, lambda game: _room(game).configure(token, body))


@router.post("/{game_id}/move", summary="Move someone (host only)")
def move(game_id: str, body: RoomMove, token: SeatToken) -> RoomView:
    """Puts a person or a bot in a place (even places are team 0); whoever was there takes
    theirs."""
    return run_game(game_id, lambda game: _room(game).move(token, body.member, body.place))


@router.post("/{game_id}/shuffle", summary="Draw the teams (host only)")
def shuffle(game_id: str, token: SeatToken) -> RoomView:
    return run_game(game_id, lambda game: _room(game).shuffle(token))


@router.put("/{game_id}/bots", summary="Put bots in free places (host only)")
def set_bots(game_id: str, body: RoomBots, token: SeatToken) -> RoomView:
    """Each bot goes to its `place`, over the bot that was there; one a person has taken
    meanwhile is left out. Someone who joins later takes a bot's place."""
    return run_game(game_id, lambda game: _room(game).set_bots(token, body.bots))


@router.delete("/{game_id}/members/{member}", summary="Remove someone (host only)")
def remove(game_id: str, member: str, token: SeatToken) -> RoomView:
    return run_game(game_id, lambda game: _room(game).remove(token, member))


@router.post(
    "/{game_id}/start",
    summary="Start the game (host only)",
    responses={400: {"description": "There are free places"}},
)
def start(game_id: str, body: RoomBots, token: SeatToken) -> RoomStarted:
    """Starts with everyone who has a place, and `bots` in the free ones. The host's browser
    plays the client-side ones with the answer's `bots`."""
    return run_game(game_id, lambda game: _room(game).start(token, body.bots))


@router.get("/{game_id}/started", summary="What starting answered (host only)")
def started_game(game_id: str, token: SeatToken) -> RoomStarted:
    """The same answer again, for a host whose browser lost it."""
    return run_game(game_id, lambda game: started(game, token))


@router.post(
    "/{game_id}/again",
    summary="Back to the room, once the game is over",
    responses={400: {"description": "The game isn't over"}},
)
def play_again(game_id: str, token: SeatToken) -> RoomView:
    """Anyone who was in the room takes everybody back to it, for 5 more minutes."""
    return run_game(game_id, lambda game: again(game, token))
