# Backend (FastAPI)

Every module says in its docstring what it does. What only one part needs is in `../.claude/rules/`:
`truco-engine.md`, `truco-session.md`, `game-platform.md` (storage, polls, seats, for any game), `setup.md` (rooms), `party.md`, `offline.md`, and one per game.

```
app/
  main.py          app factory; everything is under /api
  config.py        settings, from the environment (../.env.example)
  db.py, models.py the engine, the tables and their Read schemas
  signing.py       signs stored games with STATE_KEY
  ratelimit.py     limits per client address, kept in the database
  observability.py logging
  routers/         one module per resource
  cards/           the Spanish and the English deck
  party/           Modo Fiesta's shared core
  truco/           truco's engine        <game>/        any other game's rules
  bots/            truco's server bots
  games/           games at the table: platform.py (any game), <game>/ (one game), session.py and schemas.py (truco)
migrations/        Alembic
browser/           Python only for the offline games
tests/             pytest; the `client` fixture is a TestClient on a temporary DATA_DIR
```

## Layers

`tests/test_layers.py` and `tests/test_local.py` check these imports.

- The decks and the engines import no web or database code.
- The platform (`games/platform.py`, `table_schemas.py`, `characters.py`) imports no game.
- A game doesn't import another. Conga is the one exception (ADR 0018).
- What `games/local.py` imports runs in the browser: no FastAPI, SQLModel or database, and no loop over `GAMES.values()` when it loads.

## Conventions

- Type every route's return value (`-> ThingRead`): the OpenAPI schema and the frontend's types come from it.
  Response models are `*Read` classes; never return a table model that has one.
- Give every route a `summary=` and a docstring with what a caller must know. Keep `docs/api.md` or `docs/api/<game>.md` in step.
- Routes are sync `def`: they run in a threadpool, and database calls block.
- Errors: `raise HTTPException(status, "message")`. The frontend shows `detail`.
- A new router goes in the tuple in `main.py`, with its tag in `openapi.py`. A game's needs neither: its entry registers it.
- Tokens travel in headers (`X-Seat-Token`, `X-Host-Token`), never in URLs. Unknown token 403, missing header 422.

## Database

- SQLite locally, Postgres on Vercel: keep queries portable.
- **After changing a model:** `make migration m="..."`, then review it: a rename comes out as drop and add, and data changes are written by hand. `tests/test_migrations.py` fails while models and migrations disagree.
- **Keep each migration compatible with the last release,** which serves until the new one is live: add nullable or defaulted columns, and drop in a later release.
- Never edit a migration that reached `main`.
- The local SQLite migrates on first use. Production is migrated by its Vercel build, never by the app.

## Logging

- `log = structlog.get_logger("area")`, then `log.info("area.what", key=value)`. Event names are dotted and stable; values are fields, never formatted into the message.
- Every line of a request carries its `request_id`, and a game's its `game_id`. Polls log at debug.
- `log.exception(...)` keeps the stack. Tests read logs with `structlog.testing.capture_logs()`.
- Browser entries arrive by `POST /api/logs` with `source="frontend"`.

## Tests

- `make test-api` runs them on every core. One file: `uv run pytest tests/truco/test_hand.py -k envido`.
- A test that plays a whole game creates it with `speed: instant` and sends `since` with every request, as the app does: without them it waits for real deals and loads every step each time.
- What needs the end of a truco partido over HTTP starts it close to it (`near_the_end`, in `tests/test_games_api.py`): `test_client_bots.py` plays whole ones, without HTTP.
- A test that needs a bot to move, and not to move well, makes it think less: `monkeypatch` its `WORLDS`, `NODES` or `CANDIDATES`.
- The tests that a level beats the one below have few games to spare: measure the margin before cutting them.
- On Postgres: `TEST_DATABASE_URL=postgresql://... uv run pytest`. **It drops the tables**: never point it at production.
- `uv add <pkg>`, `uv add --dev <pkg>`.
