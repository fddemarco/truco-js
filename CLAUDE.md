# Truco

Truco tournament webapp with an RL-powered bot

Stack:
- **backend/**: FastAPI (Python 3.12, uv) + the truco engine
- **frontend/**: SvelteKit (SPA, adapter-static) + TypeScript + Tailwind v4

## Architecture

```
UI ──/api (vite proxy | Vercel rewrite)──▶ FastAPI ──▶ SQLite data/app.sqlite | Postgres on Vercel (SQLModel)
                             │
                             ├─ app/truco/   pure-Python game engine
                             ├─ app/bots/    configurable local bot strategies (strict + interactive)
                             ├─ app/routers/analytics.py  read-only analytical tables (win rates)
                             ├─ app/cards/   the Spanish deck every card game shares
                             └─ app/games/   game sessions (stateless: loaded and saved per request): platform.py (seats, tokens, presence, steps, the deal timer, for any table game) + session.py (truco's)
```

- **The API is stateless** so it runs as Vercel serverless functions: no game is kept in memory, nothing runs between requests (the table deals when a poll finds its wait over), and clients poll. Don't add background threads, in-process caches of game state, streams or local-disk state. See `backend/CLAUDE.md`.

- **Two rule modes**, chosen when a tournament or one-off game starts: strict (restricted moves, for the RL bot) and interactive (simulated real table for multiplayer, engine as referee). See `backend/CLAUDE.md`.
- **Four formats**, also chosen at the start and played in either mode: reglamento (3 v 3, redondas and pica-pica), redonda (3 v 3, no pica-pica), parejas (2 v 2, four seats, every mano redonda; not in the reglamento) and pica-pica (1 v 1, two seats, no señas).
- **A games hub.** `/` is the hub (a tile per game, `frontend/src/lib/games.ts`); truco lives under `/truco` (old `/play`, `/learn`, `/rules` links redirect); the table stays at `/play/<id>` for every game. Escoba de 15 is playable (`/escoba`, below); chinchón and chancho va are planned and show as coming soon. A table game is an engine package beside `app/truco/` plus a `TableGame` subclass (`app/games/platform.py`), named by `GameKind`; in the UI, a `TableSession` subclass and its table drawn inside the shared table kit (`frontend/src/lib/table/`: polling, seats, lobby, beats, stored tokens), which imports no game.
- **Escoba de 15:** rules in `docs/reglamento-escoba-15.md` (E1-E9, citing the Juegos Bonaerenses reglamento's articles), engine in `backend/app/escoba/` (game.py: Hand, Partida, the count; bots.py: server bots facil / normal / dificil), at the table in `backend/app/games/escoba/` (EscobaSession, its schemas) with `POST /api/escoba` and `POST /api/escoba/{id}/play`; join, view and seat reset are the shared `/api/games/...` routes, whose view is any game's (`game` says which). UI in `frontend/src/lib/escoba/` (EscobaSession, EscobaTable, CountPanel), setup at `/escoba`, rules at `/escoba/rules` (es/en). Formats parejas, mano a mano, tres, cuatro; target 15, 21 or 30; offline like truco. No client-side bots, lab adapter or Modo Fiesta yet.
- **Docs for people:** `README.md` (entry point and docs index), `docs/api.md` (every endpoint with curl examples; Swagger UI at `/api/docs`), `docs/experiments.md` (the `/lab` pages and offline tools), `docs/deployment.md`, `docs/table-design.md` (the table's design guide: layers, colours, controls, the rules a UI change keeps and the decisions behind them; read it before changing the table). Keep them in sync when you change what they describe.
- **The rules are the spec.** `docs/reglamento-truco-sepica.md` is the official Se Pica TSA reglamento (Spanish). Engine code cites rule numbers (e.g. `(15.1)`). Check the rule before changing behaviour.
- `backend/app/truco/` has no web or DB dependencies, so the API and the future RL bot share it. See `backend/CLAUDE.md`.
- The UI shows the reglamento in Spanish and English (`frontend/src/lib/rules/`). Game terms (mano, ronda, envido, truco, pica-pica, parda, quiero, irse al mazo, malas/buenas, señas...) stay in Spanish in every language, in UI copy too.
- **Experiments** (`experiments/`) compute analytical tables offline with the engine and write them to the app's database (SQLite, or `DATABASE_URL`); the API only reads them. `experiments/win_rates.py`: hand strength for pica-pica (exact) and redonda (3 v 3, Monte Carlo), compressed to what decides each canto with local bots: envido by tanto, truco by the hand's truco ranks (502 patterns) and the card order every player uses; each row has the win rate at every seat from the mano and their mean (`strength`). About 4k rows in the `win_rate` table behind `GET /api/analytics/win-rates`. Its tests live in `backend/tests/` (`pythonpath` includes the repo root).
- **Client-side bots** (`frontend/src/lib/bots/`) run in the browser of whoever hosts the game, on a TypeScript port of the strict engine (`sim/`, ~280x the Python engine's speed; one against one and, for team bots, the mano redonda with partners) that the bot lab also runs in Node. The Python engine stays the spec and the multiplayer referee; `make golden` records seeded Python games and the TS tests must replay them exactly. At the table, rated bots (strict pica-pica) and team bots (strict parejas and redonda: a core × a fair seña layer, from the setup page's bot builder, kept in the browser 30 days at most) play from the host's browser through `/api/games/{id}/bot`, and the setup page picks them from a grid ordered by Elo, grouped by tier (team bots rated by `pnpm lab team roster`). See `frontend/CLAUDE.md`.
- **The bot lab is game-agnostic**: `frontend/packages/lab` (`@juegos/lab`, a pnpm workspace package) runs evaluation, tuning and Elo for any game through a `LabGame` adapter (truco's: `frontend/src/lib/bots/lab/play.ts`); a new game's bots get the lab by writing an adapter that passes `checkGame`. See `frontend/packages/lab/README.md`.
- **Offline games** (`frontend/src/lib/local/`, `backend/app/games/local.py`): a game where every human plays on this device (one human against bots, or local multiplayer) runs in the browser, with the backend's own Python game code in Pyodide (a Web Worker), so it needs no network once the page has loaded. Its id starts with `local.`; the API client sends its requests to the worker, which answers with the same JSON as the server, so the table, polling and client-side bots are unchanged. The game is kept in localStorage after every move. A service worker (`frontend/src/service-worker.ts`) caches the app, the art and Pyodide. `pnpm pyodide` (run by `pnpm dev` and `pnpm build`) puts Pyodide and the pydantic wheels the backend locks in `uv.lock` in `frontend/static/pyodide/` (gitignored). The Python code shipped to the browser must not import FastAPI, SQLModel or the database (`tests/test_local.py` checks it). Online games still go through the server.
- **Installable and full screen on phones**: `frontend/static/manifest.webmanifest` + the service worker make the app installable (Add to Home screen), and it then opens full screen from its own icon on Android and iPhone. In a phone's browser, a full-screen button (Fullscreen API; not on iPhones, which refuse it) sits in the homes' corners and the table menus; computers get none (the browser's own F11). See `frontend/src/lib/screen.svelte.ts`.
- **Modo Fiesta** (party mode, `docs/party-mode.md`): an option of one-off games in either mode (`party` in `POST /api/games`): a hidden deck of up to five modifiers, revealed every 10 combined points. Each modifier is one pluggable class in `backend/app/truco/party/modifiers/`; server bots use powers through `backend/app/bots/party.py`; client-side bots don't play it yet.
- **Modo Fiesta tests:** each modifier has its rule tests (`backend/tests/truco/test_party.py`), whole partidos in every format and mode it can be drawn for with view invariants checked after every move (`tests/test_party_every_modifier.py`), and the views those games produce drawn by the real table (`make party-views` writes `frontend/src/lib/components/party/views.json`, `PartyTables.test.ts` renders them). A new modifier is covered by all three once registered; run `make party-views` after adding one.
- Everything under `data/` is local state and gitignored. `make clean` resets it.
- **Art** (avatars, señas, cards) is made with an image model from `docs/art-prompts.md`. Source images live in `assets/` (gitignored, local). Avatar galleries are cut out and aligned by `tools/art/avatars.py`, a standalone uv script, which also edits señas the model can't draw (mirror, lift brows, patch, Inkscape SVG overlays). Final avatars live flat in `assets/avatars/<character>/` (base, portrait, 8 señas) with no dependencies between them; work files go to `assets/work/`. `pnpm import-art` writes the committed WebPs to `frontend/static/`. The workflow and the review bar for señas are in `docs/art-prompts.md`.

## Commands

| Task | Command |
|---|---|
| Install deps | `make install` |
| Run API (:8000) + UI (:5173) | `make dev` (`HOST=0.0.0.0 make dev` to play online across the network) |
| All tests | `make test` (`make test-api` / `make test-web`) |
| Lint + typecheck | `make lint` (ruff, pyright, svelte-check, prettier) |
| Tests with coverage floors (as CI) | `make coverage` (backend `fail_under` in `pyproject.toml`, frontend thresholds in `vite.config.ts`) |
| Format | `make fmt` |
| Regenerate TS API types | `make gen-api` |
| Process an avatar gallery | `uv run tools/art/avatars.py sheet <character> <gallery>` |
| Edit a seña (mirror, lift, patch, SVG overlay, realign) | `uv run tools/art/avatars.py <command> ...` (`--help` for each) |
| Import approved art | `cd frontend && pnpm import-art [--partial]` |
| Migrate the database / new migration | `make migrate` (`DATABASE_URL=... make migrate`) / `make migration m="add bot elo"` |
| Run the backend tests against Postgres | `cd backend && TEST_DATABASE_URL=postgresql://... uv run pytest` (drops its tables) |
| Compute the win-rate tables (~10 min) | `make win-rates` (`ARGS="--format redonda --policy random"`, `--deals`, `--skip-envido`...; `DATABASE_URL=... make win-rates` for Neon) |
| Record golden games for the bots' sim parity test | `make golden` |
| Record Modo Fiesta table views per modifier for the UI tests | `make party-views` (after changing a view or a modifier) |
| Load a game from a bug report (table menu > Informe de depuración) | `cd backend && uv run python -m app.games.inspect report.json [--view SEAT \| --logs]` |
| Bots' sim throughput | `cd frontend && pnpm lab:bench` |
| Bot lab: status, evaluate, tune, RL, Elo ratings (the `bot-lab` skill drives it) | `cd frontend && pnpm lab status` (`pnpm lab eval <bot> --vs champion --hypothesis "..."`, `pnpm lab rl --iterations 20 --slug rl-x`, `pnpm lab elo` rates every bot into notebook/ratings.md, `pnpm lab cfr --iterations 600000` trains the MCCFR table, `pnpm lab team eval socio-sheriff --vs local-sheriff --players 4`, `pnpm lab team elo --players 6` `pnpm lab team sweep --grid log` and `pnpm lab team gap` (the coordination gap to a clique oracle) for 2 v 2 / 3 v 3, `pnpm lab team roster --units 400` rates every table team bot into teamRoster.json; a team is a lineup `a+b+c` of `<core>@<layer>` bots) |
| Read the logs (backend + frontend, JSON lines) | `tail -f data/logs/app.jsonl` (`LOG_LEVEL=DEBUG` adds polling; browser debug entries such as beats stay in `window.__trucoLogs`) |

Run Python through uv (`cd backend && uv run ...`) and JS through pnpm (`cd frontend && pnpm ...`). Never use pip or npm.

## Deploy (Vercel)

Step-by-step guide for people: `docs/deployment.md` (keep it in sync with this section). One Vercel project from the repo root with two services (`vercel.json`, Vercel services): `frontend` (root `frontend/`, Vite preset, the static SPA in `build/` with an `index.html` fallback) serves `/*`, and `backend` (root `backend/`, FastAPI preset, `app.main:app`) serves `/api/*` and sees the full path, so routes keep their `/api` prefix. Neither calls the other server-side (the browser calls `/api` on the same domain). The frontend's one binding (`BACKEND_URL`) is only for `vercel dev`, where `/api` requests reach the Vite dev server and its proxy needs the backend's random port. Python dependencies come from `backend/pyproject.toml` + `uv.lock`, the version from `backend/.python-version`. The database is the Neon project linked in `.neon`, declared in `neon.ts` (Postgres only, free tier; `neon deploy` applies it). Env vars in Vercel (Preview and Production): `DATABASE_URL` (the Neon branch's pooled Postgres URL), `STATE_KEY` (required: signs the stored game state, `openssl rand -base64 32`), `ACCESS_PASSWORD` (the app's shared password: Vercel's free plan has no password protection, see `backend/app/access.py`), `LOG_FILE=false`, `LOG_FORMAT=json`. The analytics tables come from `DATABASE_URL=<pooled URL> make win-rates`, run by hand. Never point `TEST_DATABASE_URL` at the `production` branch: the suite drops its tables (use `neon checkout dev --create`). The schema is versioned with Alembic (`backend/migrations/`): `make migration m="..."` after changing a model, review it, and `make test` fails if models and migrations disagree. The local SQLite migrates on first use; production builds run `python -m app.db migrate` (`backend/vercel-build.sh`), previews never do (they share the production database).

**Deploys:** Vercel's GitHub integration deploys: every branch gets a preview, `main` goes to production (after the migrations). GitHub Actions (`.github/workflows/ci.yml`) only runs the checks (ruff with bandit's `S` rules, pyright on `backend/app`, pytest and vitest with coverage floors, svelte-check, prettier, build, `make gen-api` drift) on PRs and `main`, with no credentials. `audit.yml` checks the shipped dependencies for advisories (lockfile PRs, `main`, weekly); dependency updates are made by hand (no Dependabot). App secrets (`DATABASE_URL`, `STATE_KEY`, `ACCESS_PASSWORD`) live only in Vercel. There is no IaC: Vercel and Neon are configured in their dashboards (`neon.ts` for Neon).

## Rules

1. **Engine changes need tests** in `backend/tests/truco/`, citing the rule they cover. Features not implemented yet are marked `TODO` in the module docstrings. New rules must state which mode(s) they apply to and be tested in each.
2. **After changing any API route or model, run `make gen-api`.** The frontend uses the generated types in `frontend/src/lib/api/schema.d.ts`. Never edit that file by hand.
3. Response models are `*Read` classes in `app/models.py`. Table models are not returned directly when a Read model exists.
4. Add tests with every backend change. For API tests, use the `client` fixture, which runs against a temporary DATA_DIR. Run `make lint test` before calling a task done.
5. A hook auto-formats edited files (ruff for backend, prettier for frontend), so don't hand-format.

## Skills

Use these project skills (in `.claude/skills/`) for common tasks:
- `add-endpoint`: add an API endpoint
- `add-page`: add a UI page
- `run-dev`: start, verify and debug the app locally
- `bot-lab`: improve the client-side bots (status, ideate, build, evaluate, tune, verdict, promote)

See also `backend/CLAUDE.md` and `frontend/CLAUDE.md`.
