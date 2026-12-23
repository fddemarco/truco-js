# Truco

A card games webapp: truco with an RL-powered bot, escoba de 15, chinchón, conga, chancho va, casita robada, canasta, dominó, Letrero (a crossword board game in Spanish and English), generala (with 3D dice), batalla naval (on a 3D table), poker (Texas Hold'em with play chips), a solitaire with the Spanish deck, mahjong solitaire and ¿Dónde está la bolita? (follow the cup, in 3D) (the home page is a hub with a tile per game). You can play one against one, two against two or three against three, against people (on one device or online) and bots. It follows the official [Se Pica TSA reglamento](docs/reglamento-truco-sepica.md).

**Stack:** FastAPI + SQLModel (SQLite locally, Neon Postgres on Vercel) · a pure-Python truco engine · SvelteKit SPA + TypeScript + Tailwind · client-side bots on a TypeScript port of the engine.

## Documentation

| I want to...                                            | Read                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Run it on my machine                                    | [Quick start](#quick-start) below                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Call or test the API (cantos, señas, games, bots)       | [docs/api.md](docs/api.md), or the live Swagger UI at `/api/docs`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Try voice cantos or camera señas                        | Ajustes > Voz y cámara (opt-in, local only); the lab pages in [docs/experiments.md](docs/experiments.md) (`/lab/voz`, `/lab/senas`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Deploy it (Vercel + Neon, migrations)                   | [docs/deployment.md](docs/deployment.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Understand how the code fits together                   | [Architecture](#architecture) below, then [backend/CLAUDE.md](backend/CLAUDE.md) and [frontend/CLAUDE.md](frontend/CLAUDE.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Know the rules the engine implements | [docs/reglamento-truco-sepica.md](docs/reglamento-truco-sepica.md) (Spanish, the spec) and [docs/state-machine.md](docs/state-machine.md) (who may act in each phase of a mano); escoba: [docs/reglamento-escoba-15.md](docs/reglamento-escoba-15.md); chinchón: [docs/reglamento-chinchon.md](docs/reglamento-chinchon.md); conga: [docs/reglamento-conga.md](docs/reglamento-conga.md); chancho va: [docs/reglamento-chancho-va.md](docs/reglamento-chancho-va.md); casita robada: [docs/reglamento-casita-robada.md](docs/reglamento-casita-robada.md); canasta: [docs/reglamento-canasta.md](docs/reglamento-canasta.md); dominó: [docs/reglamento-domino.md](docs/reglamento-domino.md); Letrero: [docs/reglamento-palabras.md](docs/reglamento-palabras.md); generala: [docs/reglamento-generala.md](docs/reglamento-generala.md); batalla naval: [docs/reglamento-batalla-naval.md](docs/reglamento-batalla-naval.md); poker: [docs/reglamento-poker.md](docs/reglamento-poker.md); solitario español: [docs/reglamento-solitario.md](docs/reglamento-solitario.md); mahjong solitaire: [docs/reglamento-mahjong-solitario.md](docs/reglamento-mahjong-solitario.md); ¿Dónde está la bolita?: [docs/reglamento-bolita.md](docs/reglamento-bolita.md) |
| Improve the bots                                        | [docs/experiments.md](docs/experiments.md#offline-tools) and the `bot-lab` skill                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Make or change art (avatars, señas, cards)              | [docs/art-prompts.md](docs/art-prompts.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Change the table's look or controls (design guardrails) | [docs/table-design.md](docs/table-design.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Read the Party Mode plan (modifiers, balancing)         | [docs/party-mode.md](docs/party-mode.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Know why the architecture is the way it is (ADRs)       | [docs/adr/](docs/adr/README.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

## Quick start

Requirements: [uv](https://docs.astral.sh/uv/) (it installs Python 3.12 itself), Node 20+ with [pnpm](https://pnpm.io/) 10+, and make.

```bash
make install
make dev
```

| What                  | URL                                                                                          |
| --------------------- | -------------------------------------------------------------------------------------------- |
| The app               | http://localhost:5173                                                                        |
| API docs (Swagger UI) | http://localhost:8000/api/docs (also through the app's port: http://localhost:5173/api/docs) |
| Health check          | http://localhost:8000/api/health                                                             |

Locally, the database is SQLite in `data/app.sqlite` (created and migrated on first use), and logs go to `data/logs/app.jsonl`. Settings are environment variables, documented in [.env.example](.env.example).

- **Play online on your network:** `HOST=0.0.0.0 make dev`, then share `http://<this machine>:5173`.
- **Offline games:** a game where you're the only human (or everyone plays on this device) runs in the browser, with no server or database, and keeps working without a connection once the page has loaded. `pnpm dev`/`pnpm build` fetch what it needs (Pyodide and pydantic) into `frontend/static/pyodide/`.
- **On a phone:** install it from the browser (Chrome's _Install_ / _Add to Home screen_, or Safari's _Share → Add to Home Screen_; the games hub offers it) and it opens full screen from its own icon. In the browser, the full-screen button in the homes' corners and the table menu hides the bars on Android.
- **Voice cantos lab:** run `cd frontend && pnpm vosk-model` once to fetch the speech model.
- **Start over:** `make clean` deletes `data/` (the database, running games and logs).

## Common tasks

```bash
make help           # every target
make test           # pytest + vitest (make test-api / make test-web)
make lint           # ruff + svelte-check + prettier
make fmt            # format everything
make gen-api        # regenerate the frontend's API types after changing a route or model
make migration m="add bot elo"   # a new Alembic migration after changing a table model
make win-rates      # compute the hand-strength tables (~10 min)
tail -f data/logs/app.jsonl      # follow the logs (LOG_LEVEL=DEBUG make dev adds polling)
```

Run Python through uv (`cd backend && uv run ...`) and JavaScript through pnpm (`cd frontend && pnpm ...`). Don't use pip or npm.

### When a game breaks

At the table, open the menu and pick **Informe de depuración** (or run `__trucoReport()` in the browser console). It downloads a JSON report: the tab's log (with every deal, move, reveal and result of an offline game's engine, and any UI error with its stack), the last view the table drew and, for an offline game (`local.…`), the whole game as the browser saved it. Load it back with the same engine:

```bash
cd backend
uv run python -m app.games.inspect report.json           # the state: score, hands, deck, who acts, legal moves, last events
uv run python -m app.games.inspect report.json --view 0  # seat 0's view, as the API's JSON
uv run python -m app.games.inspect report.json --logs    # the log, one line per entry
```

`app.games.inspect.load(report)` gives the `GameSession`, to replay the bug in a test. Online games also log on the server (Vercel's logs), and the frontend ships its `info` and higher entries there with `POST /api/logs`.

## Architecture

```
browser (SvelteKit SPA) ──/api──▶ FastAPI ──▶ SQLite (local) | Neon Postgres (Vercel)
   │                                 ├─ app/truco/    pure-Python engine: the rules, both modes, every format
   │                                 ├─ app/games/    game sessions: seats, tokens, per-seat views, the deal
   │                                 ├─ app/bots/     the server's local bot strategies
   │                                 └─ app/routers/  the HTTP API (docs/api.md)
   └─ lib/bots/  client-side bots, played by the host's browser on a TypeScript port of the engine
```

- **Stateless API.** No game is kept in memory, and nothing runs between requests. Every request loads the game from the database and saves it back, and clients poll the table about every 2 seconds. That is what lets it run as Vercel serverless functions.
- **Two rule modes:** `strict` (only the player in turn acts, the envido is settled truthfully, señas are moves; built for the bots and RL) and `interactive` (a real table with the engine as referee: cantos out of turn, declared and possibly false tantos, reclamos, timed señas).
- **Five formats:** `reglamento` (3 v 3, redondas and pica-pica), `redonda` (3 v 3, no pica-pica), `parejas_pica_pica` and `parejas` (the same two for 2 v 2, not in the reglamento) and `pica_pica` (1 v 1).
- **The rules are the spec.** The engine cites rule numbers from the reglamento, and engine changes come with tests that cite the rule they cover.
- **Game terms stay in Spanish** (mano, envido, truco, quiero, señas...), in the English UI and in the API too.

## Project layout

```
backend/      FastAPI app (app/), the truco engine (app/truco/), Alembic migrations, tests
frontend/     SvelteKit SPA, client-side bots and their lab (src/lib/bots/), the table kit every game shares (src/lib/table/), the game-agnostic bot lab (packages/lab/)
experiments/  offline computations that write to the database (win rates, golden games)
docs/         the reglamento, the API guide, experiments, deployment, art workflow
tools/art/    the avatar and seña image pipeline
tools/words/  builds the word game's dictionaries from their free sources
data/         local state: database, logs (gitignored)
.claude/      Claude Code skills and the auto-format hook (see CLAUDE.md)
```
