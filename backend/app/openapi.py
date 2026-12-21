"""What the interactive API docs (Swagger UI at `/api/docs`, ReDoc at `/api/redoc`) say about the
API as a whole. They live under `/api` because only `/api/*` reaches the backend, on Vercel and
through the Vite dev proxy. The full guide, with curl examples, is `docs/api.md`."""

DOCS_URL = "/api/docs"
REDOC_URL = "/api/redoc"
OPENAPI_URL = "/api/openapi.json"

DESCRIPTION = """
The API behind the Truco webapp. The game follows the
[Se Pica TSA reglamento](https://github.com/fddemarco/truco-js/blob/main/docs/reglamento-truco-sepica.md);
rule numbers like (11.4) point into it. The full guide, with curl walkthroughs, is
[docs/api.md](https://github.com/fddemarco/truco-js/blob/main/docs/api.md).

### Trying it here

1. **Password.** When the server has `ACCESS_PASSWORD` set (production), every route but
   `health` and `access` answers 401 `access_required` until you send the password with
   `POST /api/access` below (or enter it in the app: the cookie is shared). Locally there is
   no password.
2. **Create a game** with `POST /api/games`. Pick the *Pica-pica against a bot* example: it
   answers with the game's `id`.
3. **Take your seat** with `POST /api/games/{game_id}/join` (seat 0). It answers with your
   seat `token`. Paste it into the `X-Seat-Token` field of the routes below.
4. **Look at the table** with `GET /api/games/{game_id}`. The first mano is dealt a couple of
   seconds after everyone joined (`deal_at`), on the first request after that. Once it is
   dealt, `my_cards` are your cards and `actions` your legal moves right now.
5. **Move** with `POST /api/games/{game_id}/act`: send one of `actions` as `action`. The
   examples cover every canto (envido, truco and their answers), playing a card and the strict
   señas. Interactive-mode señas, with a body spot and a duration, are
   `POST /api/games/{game_id}/sena`.

Game terms (mano, ronda, envido, truco, quiero, seña, irse al mazo...) stay in Spanish, in
the API too: action kinds are the Spanish expressions (`quiero`, `no_quiero`,
`me_voy_al_mazo`).
"""

TAGS = [
    {"name": "health", "description": "Liveness check. Never behind the password."},
    {
        "name": "access",
        "description": "The shared password (`ACCESS_PASSWORD`). Entering it sets the "
        "`truco_access` cookie (30 days) that every other route checks.",
    },
    {
        "name": "games",
        "description": "Game sessions: create a truco game, join a seat, read the table (of "
        "any game), move (cantos, cards, señas), and the moves of client-side bots. Seat tokens "
        "travel in the `X-Seat-Token` header, never in the URL. Clients poll "
        "`GET /api/games/{game_id}` about once a second: there is no push.",
    },
    {
        "name": "escoba",
        "description": "Escoba de 15: create a partida and play a card. Joining a seat and "
        "reading the table go through `games`, like every table game.",
    },
    {
        "name": "chinchon",
        "description": "Chinchón: create a partida and move (draw, throw or cut). Joining a "
        "seat and reading the table go through `games`, like every table game.",
    },
    {
        "name": "chancho",
        "description": "Chancho va: create a partida and move (pass a card or put the hand "
        "down). Joining a seat and reading the table go through `games`, like every table game.",
    },
    {
        "name": "bots",
        "description": "Local bot presets and saved bots. Anyone lists and plays a saved bot; "
        "changing or deleting one takes the `X-Bot-Token` returned when it was created.",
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
]
