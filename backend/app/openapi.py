"""What the interactive API docs (Swagger UI at `/api/docs`, ReDoc at `/api/redoc`) say about the
API as a whole. They live under `/api` because only `/api/*` reaches the backend, on Vercel and
through the Vite dev proxy. The full guide, with curl examples, is `docs/api.md`."""

from app.games.catalogue import GAMES

DOCS_URL = "/api/docs"
REDOC_URL = "/api/redoc"
OPENAPI_URL = "/api/openapi.json"

DESCRIPTION = """
The API behind Ignitro, a bar table of games. Truco, the first of them, follows
[its reglamento](https://github.com/fddemarco/truco-js/blob/main/docs/reglamento-truco.md);
rule numbers like (11.4) point into it. The full guide, with curl walkthroughs, is
[docs/api.md](https://github.com/fddemarco/truco-js/blob/main/docs/api.md).

### Trying it here

1. **Create a game** with `POST /api/games`. Pick the *Pica-pica against a bot* example: it
   answers with the game's `id`.
2. **Take your seat** with `POST /api/games/{game_id}/join` (seat 0). It answers with your
   seat `token`. Paste it into the `X-Seat-Token` field of the routes below.
3. **Look at the table** with `GET /api/games/{game_id}`. The first mano is dealt a couple of
   seconds after everyone joined (`deal_at`), on the first request after that. Once it is
   dealt, `my_cards` are your cards and `actions` your legal moves right now.
4. **Move** with `POST /api/games/{game_id}/act`: send one of `actions` as `action`. The
   examples cover every canto (envido, truco and their answers), playing a card and the strict
   señas. Interactive-mode señas, with a body spot and a duration, are
   `POST /api/games/{game_id}/sena`.

Game terms (mano, ronda, envido, truco, quiero, seña, irse al mazo...) stay in Spanish, in
the API too: action kinds are the Spanish expressions (`quiero`, `no_quiero`,
`me_voy_al_mazo`).
"""

_SHARED = "Joining a seat and reading the table go through `games`, like every table game."

TAGS = [
    {"name": "health", "description": "Liveness check."},
    {
        "name": "games",
        "description": "Game sessions: create a truco game, join a seat, read the table (of "
        "any game), move (cantos, cards, señas), and the moves of client-side bots. Seat tokens "
        "travel in the `X-Seat-Token` header, never in the URL. Clients poll "
        "`GET /api/games/{game_id}` about every 2 s: there is no push.",
    },
    {
        "name": "rooms",
        "description": "Where an online game of any kind is set up: create a room, share its "
        "id, and its host chooses what to play, the teams and the bots, and starts. The room is "
        "read with `GET /api/games/{game_id}` and becomes the game under the same id, for the "
        "same tokens.",
    },
    *(
        {"name": entry.path, "description": f"{entry.about} {_SHARED}"}
        for entry in GAMES.values()
        if entry.about  # truco's is the shared one, `games`
    ),
    {
        "name": "bots",
        "description": "The local bot presets a bot seat plays as (`bot_preset`).",
    },
    {
        "name": "analytics",
        "description": "Read-only analytical tables computed offline by `experiments/`.",
    },
    {"name": "logs", "description": "Intake for the browser's structured log entries."},
    {
        "name": "training",
        "description": "Partidos players won against the client-side bots, kept as training "
        "material for stronger bots. Every record is replayed by the engine before it is kept.",
    },
    {
        "name": "account",
        "description": "The account of a player who signed in with Google, and the fósforos and "
        "things it has. Its token travels in the `X-Account-Token` header, never in the URL.",
    },
]
