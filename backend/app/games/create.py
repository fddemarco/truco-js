"""Turning each game's create request into its table, for everywhere one is made: the API's
create routes, a room when it starts (app/games/room_games.py) and the browser's offline games
(app/games/local.py, so no web or database imports). What can't be played raises `GameError`,
or `ValueError` from the engine."""

from typing import Any

from app.canasta.game import Config as CanastaConfig
from app.domino.game import Config as DominoConfig
from app.escoba.game import Config as EscobaConfig
from app.games import setup
from app.games.canasta.schemas import CanastaCreate
from app.games.canasta.session import CanastaSession
from app.games.canasta.session import seats as canasta_seats
from app.games.casita.schemas import CasitaCreate
from app.games.casita.session import CasitaSession
from app.games.casita.session import config as casita_config
from app.games.casita.session import seats as casita_seats
from app.games.chancho.schemas import ChanchoCreate
from app.games.chancho.session import ChanchoSession
from app.games.chancho.session import config as chancho_config
from app.games.chancho.session import seats as chancho_seats
from app.games.chinchon.schemas import ChinchonCreate
from app.games.chinchon.session import ChinchonSession
from app.games.chinchon.session import config as chinchon_config
from app.games.chinchon.session import seats as chinchon_seats
from app.games.conga.schemas import CongaCreate
from app.games.conga.session import CongaSession
from app.games.conga.session import config as conga_config
from app.games.conga.session import seats as conga_seats
from app.games.domino.schemas import DominoCreate
from app.games.domino.session import DominoSession
from app.games.domino.session import seats as domino_seats
from app.games.escoba.schemas import EscobaCreate
from app.games.escoba.session import EscobaSession
from app.games.escoba.session import seats as escoba_seats
from app.games.generala.schemas import GeneralaCreate
from app.games.generala.session import GeneralaSession
from app.games.generala.session import config as generala_config
from app.games.generala.session import seats as generala_seats
from app.games.naval.schemas import NavalCreate
from app.games.naval.session import NavalSession
from app.games.naval.session import config as naval_config
from app.games.naval.session import seats as naval_seats
from app.games.palabras.schemas import PalabrasCreate
from app.games.palabras.session import PalabrasSession
from app.games.palabras.session import config as palabras_config
from app.games.palabras.session import seats as palabras_seats
from app.games.platform import TableGame
from app.games.poker.schemas import PokerCreate
from app.games.poker.session import PokerSession
from app.games.poker.session import config as poker_config
from app.games.poker.session import seats as poker_seats
from app.games.schemas import GameCreate, GameCreated
from app.games.session import GameSession

type Create = (
    GameCreate
    | EscobaCreate
    | ChinchonCreate
    | CongaCreate
    | ChanchoCreate
    | CasitaCreate
    | DominoCreate
    | PalabrasCreate
    | GeneralaCreate
    | CanastaCreate
    | NavalCreate
    | PokerCreate
)


def table(game_id: str, body: Create) -> TableGame[Any]:
    match body:
        case EscobaCreate():
            return EscobaSession(
                game_id,
                EscobaConfig(body.format, body.target),
                escoba_seats(body),
                speed=body.speed,
                assisted=body.assisted,
                party=body.party.setup() if body.party else None,
            )
        case ChinchonCreate():
            return ChinchonSession(
                game_id,
                chinchon_config(body),
                chinchon_seats(body),
                speed=body.speed,
                assisted=body.assisted,
                party=body.party.setup() if body.party else None,
            )
        case CongaCreate():
            return CongaSession(
                game_id,
                conga_config(body),
                conga_seats(body),
                speed=body.speed,
                assisted=body.assisted,
            )
        case ChanchoCreate():
            return ChanchoSession(
                game_id,
                chancho_config(body),
                chancho_seats(body),
                speed=body.speed,
                assisted=body.assisted,
            )
        case CasitaCreate():
            return CasitaSession(
                game_id,
                casita_config(body),
                casita_seats(body),
                speed=body.speed,
                assisted=body.assisted,
            )
        case DominoCreate():
            return DominoSession(
                game_id,
                DominoConfig(body.format, body.target),
                domino_seats(body),
                speed=body.speed,
                assisted=body.assisted,
            )
        case PalabrasCreate():
            return PalabrasSession(
                game_id,
                palabras_config(body),
                palabras_seats(body),
                speed=body.speed,
                assisted=body.assisted,
            )
        case GeneralaCreate():
            return GeneralaSession(
                game_id,
                generala_config(body),
                generala_seats(body),
                speed=body.speed,
                assisted=body.assisted,
            )
        case CanastaCreate():
            return CanastaSession(
                game_id,
                CanastaConfig(body.format, body.target),
                canasta_seats(body),
                speed=body.speed,
                assisted=body.assisted,
            )
        case NavalCreate():
            return NavalSession(
                game_id,
                naval_config(body),
                naval_seats(body),
                speed=body.speed,
                assisted=body.assisted,
            )
        case PokerCreate():
            return PokerSession(
                game_id,
                poker_config(body),
                poker_seats(body),
                speed=body.speed,
                assisted=body.assisted,
            )
        case _:
            return GameSession(
                game_id,
                setup.config(body),
                setup.seats(body),
                team_names=setup.team_names(body),
                speed=body.speed,
            )


def created(game: TableGame[Any]) -> GameCreated:
    """The answer to a create request."""
    tokens = {i: s.token for i, s in enumerate(game.seats) if s.client_bot and s.token}
    return GameCreated(id=game.id, host_token=game.host_token, bot_tokens=tokens)
