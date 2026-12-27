# Ignitro

A webapp of table games: truco with an RL-powered bot, and a hub of other card, table and one-player [games](#games). You can play one against one, two against two or three against three, against people (on one device or online) and bots. It follows the official [Se Pica TSA reglamento](docs/reglamento-truco-sepica.md).

**Stack:** FastAPI + SQLModel (SQLite locally, Neon Postgres on Vercel) · a pure-Python truco engine · SvelteKit SPA + TypeScript + Tailwind · client-side bots on a TypeScript port of the engine.

## Games

Truco, one against one, two against two or three against three, and many others: with the Spanish deck and the English one, dominó, dice, words, a naval battle, and solitaires for one. The hub at `/` shows them all.

## Documentation

Each fact is written in one place:

- **Run it on my machine:** [Quick start](#quick-start) below
- **Understand how the code fits together:** [CLAUDE.md](CLAUDE.md), then [backend/CLAUDE.md](backend/CLAUDE.md), [frontend/CLAUDE.md](frontend/CLAUDE.md), and a file per game and per part in [.claude/rules/](.claude/rules/). What a single file does is in the comment on top of it
- **Know the rules the engines implement:** `docs/reglamento-<game>.md`, in Spanish. For truco, also [docs/truco-variants.md](docs/truco-variants.md) (its other versions: flor, falta envido...) and [docs/state-machine.md](docs/state-machine.md) (who may act in each phase of a mano)
- **Call or test the API:** [docs/api.md](docs/api.md) (a game's own routes: [docs/api/](docs/api/)), or the live Swagger UI at `/api/docs`
- **Add a game:** [docs/adding-a-game.md](docs/adding-a-game.md)
- **Change the UI (design guardrails):** [docs/table-design.md](docs/table-design.md)
- **Modo Fiesta (its modifiers and their balance):** [docs/party-mode.md](docs/party-mode.md)
- **Truco's story mode (its leagues, its rivals and how hard each is):** [docs/story-mode.md](docs/story-mode.md)
- **Voice cantos, camera señas, and the offline tools (win rates, bot labs):** [docs/experiments.md](docs/experiments.md)
- **Make or change art (avatars, señas, cards):** [docs/art-prompts.md](docs/art-prompts.md)
- **Build, try and publish the Android app; choose what it has (`/dev`):** [docs/android.md](docs/android.md)
- **Deploy it (Vercel + Neon, migrations):** [docs/deployment.md](docs/deployment.md)
- **Know whose it is, and add something others made:** [docs/licensing.md](docs/licensing.md)
- **Know why something is the way it is:** [docs/adr/](docs/adr/README.md) for the architecture, [docs/ui-decisions/](docs/ui-decisions/README.md) for the UI

## Quick start

Requirements: [uv](https://docs.astral.sh/uv/) (it installs Python 3.12 itself), Node 22.18+ with [pnpm](https://pnpm.io/) 10+, and make.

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

## Project layout

```
backend/      FastAPI app (app/), the truco engine (app/truco/), Alembic migrations, tests
frontend/     SvelteKit SPA, client-side bots and their lab (src/lib/bots/), the table kit every game shares (src/lib/table/), the game-agnostic bot lab (packages/lab/)
experiments/  offline computations (win rates, golden games)
docs/         the reglamento, the API guide, experiments, deployment, art workflow
tools/art/    the avatar and seña image pipeline
tools/words/  builds the word game's dictionaries from their free sources
data/         local state: database, logs (gitignored)
.claude/      Claude Code skills, the auto-format hook and the instructions per game and per part (rules/)
```

## License

All rights reserved: this isn't open source, and reading it here gives no permission to use it. See [LICENSE](LICENSE). What others made keeps its own licence ([docs/licensing.md](docs/licensing.md)).
