# Ignitro

A webapp of table games: truco first, with an RL-powered bot, and more beside it. **Ignitro** is the app's name for players (`APP_NAME`, `frontend/src/lib/app.ts`); truco is the game, and the old identifiers that keep the name (storage keys, `app/truco/`, the repository: ADR 0021).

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
                             ├─ app/cards/   the decks the card games share: the Spanish one and the English one (english.py)
                             └─ app/games/   game sessions (stateless: loaded and saved per request): platform.py (seats, tokens, presence, steps, the deal timer, for any table game) + session.py (truco's)
```

- **The API is stateless** so it runs as Vercel serverless functions: no game is kept in memory, nothing runs between requests (the table deals when a poll finds its wait over), and clients poll, conditionally (ETag and 304: an unchanged table reads two columns, not the game).
  Don't add background threads, in-process caches of game state, streams or local-disk state.
  See `backend/CLAUDE.md`.
- **Online games start as a room**, and games where every player is on this device run offline, with the same Python in the browser (Pyodide): the engines and `app/games/` must not import FastAPI, SQLModel or the database (`tests/test_local.py`).
  See `.claude/rules/setup.md` and `offline.md`.
- **Two rule modes**, chosen when a tournament or one-off game starts: strict (restricted moves, for the RL bot) and interactive (simulated real table for multiplayer, engine as referee).
  See `backend/CLAUDE.md`.
- **Five formats**, also chosen at the start and played in either mode: reglamento (3 v 3, redondas and pica-pica), redonda (3 v 3, no pica-pica), parejas pica-pica (2 v 2, four seats, redondas and pica-pica;
  not in the reglamento), parejas (2 v 2, every mano redonda) and pica-pica (1 v 1, two seats, no señas).
- **A games hub.** `/` is the hub (a matchbox per game on a bar's table: the games are `GAMES` in `frontend/src/lib/games.ts`, and the title laid out with matches is in `frontend/src/lib/hub/`);
  truco lives under `/truco` (every game's home offers Crear sala, a room for an online game at the game's own link, `frontend/src/lib/room/`, and Partida local, `/<game>/local`;
  both are one screen shared by every game, with the size, the champion and everything else in floating menus, `frontend/src/lib/setup/`, and each game lists its options, sizes and bots as a `SetupGame`;
  old `/play`, `/truco/play`, `/learn`, `/rules` links redirect);
  the table stays at `/play/<id>` for every game.
  A table game is an engine package beside `app/truco/` plus a `TableGame` subclass (`app/games/platform.py`);
  in the UI, a `TableSession` subclass and its table drawn inside the shared table kit (`frontend/src/lib/table/`: polling, seats, lobby, beats, stored tokens), which imports no game.
- **What each game and each part is made of** is in `.claude/rules/<name>.md`: one file per game (named by its id) and per part (the bots, the table kit, truco's table, Modo Fiesta, setup and rooms, art, offline games...). Claude Code loads one by itself when a file it is about is read; `ls .claude/rules` has them all. What is only about one game goes in its file, never here.
- **A game registers itself** (`docs/adr/2026-12-23-games-register-themselves.md`): each is a set of files of its own with agreed names (`app/games/<id>/entry.py`, `lib/<id>/entry.ts`, `messages.ts`, `label.ts`, `setup.ts`, `table.ts`, `guide.ts`...), which the app and the shared tests look for.
  **To add one, follow `docs/adding-a-game.md`.** Never write a list of the games, nor a `match` or an `if` per game, in shared code: what one game needs is a field of its entry or a file in its folder.
- **One-player games** (ADR 0013) are TypeScript in the browser only: no route or Python engine.
  Their entry is in the group `solitarios`; give `GameHome` its own `play` snippet, play at `/<game>/play` and save with `soloSave` (`lib/solo/save.ts`).
- **Every new game gets the same section:** a home (`GameHome`: Crear sala, Partida local, Aprender, Reglamento, Ajustes), the shared setup screens (a `SetupGame` in `lib/<game>/setup.ts`, a `<game>/local` route), lessons from the tutorial kit (`frontend/src/lib/learn/`: a `Course` of levels with info, choice and number steps whose answers the game's own rule helpers work out, progress per game in this browser, a practice game against a bot with hints at the end), how to play (`lib/<game>/guide.ts`, drawn by `frontend/src/lib/guide/` in the table menu and at `/<game>/rules`: the controls on top, then examples with pictures for someone new, then the reglamento;
  the examples' answers come from the game's own rule helpers), the table menu (`lib/table/TableMenu.svelte`: how to play, settings, bug report, forfeit or end the game, leave) and assisted mode (`assisted` on create;
  the view's `hint` is the move a dificil bot would make). Truco's richer learning tree (`lib/tutorial/`) stays its own.
  A game too simple for lessons says `lessons: false` in its entry and has none.
- **Docs for people:** `README.md` (entry point and docs index), `docs/api.md` (the endpoints every game shares, with curl examples; a game's own are in `docs/api/<game>.md`;
  Swagger UI at `/api/docs`), `docs/experiments.md` (the voice cantos, the camera señas and the offline tools), `docs/deployment.md`, `docs/android.md` (the app for phones: try it, build it, publish it), `docs/table-design.md` (the table's design guide: layers, colours, controls, the rules a UI change keeps and why;
  read it before changing the table), `docs/ui-decisions/` (the UI decision log, a file per decision).
  Keep them in sync when you change what they describe.
- **Architecture decision records** (`docs/adr/`, how to and template in its README): every architectural decision (wide impact, global effect, hard to change: state, the API's shape, what runs where, security and abuse limits, deleting data, hosting limits) gets a record, a dated file, in the pull request that makes it: context, the decision, the options weighed, the consequences.
  An accepted record is never rewritten; a new one supersedes it.
  UI and design decisions never go in `docs/adr/`: they go in `docs/ui-decisions/` (a file per decision;
  the rules they produce stay in `docs/table-design.md`). Other non-architectural decisions stay in their own docs (`docs/party-mode.md` §9).
- **The rules are the spec.** `docs/reglamento-truco-sepica.md` is the official Se Pica TSA reglamento (Spanish).
  Engine code cites rule numbers (e.g. `(15.1)`). Check the rule before changing behaviour.
- `backend/app/truco/` has no web or DB dependencies, so the API and the future RL bot share it.
  See `backend/CLAUDE.md`.
- The UI shows the reglamento in Spanish and English (`frontend/src/lib/rules/`).
  Game terms (mano, ronda, envido, truco, pica-pica, parda, quiero, irse al mazo, malas/buenas, señas...) stay in Spanish in every language, in UI copy too.
- **Installable and full screen on phones**: `frontend/static/manifest.webmanifest` + the service worker make the app installable (Add to Home screen), and it then opens full screen from its own icon on Android and iPhone.
  In a phone's browser, a full-screen button (Fullscreen API; not on iPhones, which refuse it) sits in the homes' corners and the table menus;
  computers get none (the browser's own F11). See `frontend/src/lib/screen.svelte.ts`.
- **The Android app and the feature flags**: `frontend/android/` is the web app inside Capacitor, with truco only, nothing online, and a shop.
  `lib/flags.ts` says what each build has: the developer build (the site, with its switches at `/dev`) and the user build (Google Play).
  Whether each is on is in `lib/published.json`, which `/dev` changes with a pull request.
  A new feature that not everyone should have, or that is still being tried, gets a flag there, and what is needed to try it goes in a section of `/dev`: never a page of its own for experiments. See `docs/android.md` and `.claude/rules/shop.md`.
- Everything under `data/` is local state and gitignored. `make clean` resets it.

## Commands

- Install deps: `make install`
- Run API (:8000) + UI (:5173): `make dev` (`HOST=0.0.0.0 make dev` to play online across the network)
- All tests: `make test` (`make test-api` / `make test-web`)
- Lint + typecheck: `make lint` (ruff, pyright, svelte-check, prettier)
- Tests with coverage floors (as CI): `make coverage` (backend `fail_under` in `pyproject.toml`, frontend thresholds in `vite.config.ts`)
- Format: `make fmt`
- Build the app for phones: `cd frontend && pnpm build:app [--developer] && pnpm app:sync` (`pnpm dev:app` opens it in the browser; the APK comes from the Android workflow, `docs/android.md`)
- Regenerate TS API types: `make gen-api`
- Draw the avatars (bases, señas, portraits) from their scripts: `uv run tools/art/draw_cast.py [id...]` and `uv run tools/art/tiburon.py`, then `cd frontend && pnpm import-art --only avatars/<id>`
- Render the 3D try of Tiburón, which the app doesn't use: `uv run tools/art/tiburon_3d.py still OUT.png` (`blend` to open it in Blender, `frames` for his scene)
- Process an avatar gallery: `uv run tools/art/avatars.py sheet <character> <gallery>`
- Edit a seña (mirror, lift, patch, SVG overlay, realign): `uv run tools/art/avatars.py <command> ...` (`--help` for each)
- Build the word game's dictionaries (`--check`, `--dump es`): `uv run tools/words/build.py`
- Record the games' songs from their scores (`--check` only reads them; needs ffmpeg): `cd frontend && pnpm music <game>/<song>`
- Draw the story mode's maps and where each rival is on them: `uv run tools/story/maps.py`
- Draw the mahjong tiles: `cd frontend && pnpm gen-mahjong` (the characters' outlines: `tools/art/mahjong_glyphs.py`)
- Measure how rare each game's plays are, for the words over the table (`.claude/rules/cheers.md`): `cd backend && uv run python ../tools/scores/measure.py [game...]`
- Trace the painted stickers of those words into SVGs made of parts (`docs/art-prompts.md` Part 6): `uv run tools/cheers/drawings.py <folder>`
- Record the voice of those words: `uv run tools/cheers/voice.py <model folder>`
- Draw the MVP's victory scenes (`.claude/rules/victory.md`): `uv run tools/art/victory.py [character...]`, make their tunes: `uv run tools/victory/sounds.py tunes [character...]`, and import their voices (`docs/art-prompts.md` Part 7): `uv run tools/victory/sounds.py voices <folder>`
- Record generala's dice throws again (after changing the die, the felt or the cup): `cd frontend && pnpm bake-throws`
- Work out generala's averages again (after changing what a box is worth; `--check` compares only): `cd backend && uv run python ../tools/generala/averages.py`
- Rank poker's starting hands again (after changing what a hand is worth): `cd backend && uv run python ../tools/poker/preflop.py`
- Redraw the English deck: `uv run tools/art/english_deck.py`, then import it (`docs/art-prompts.md` §2.7)
- Make the file of achievements for Play Console, or bring their ids back (`docs/android.md`): `cd frontend && pnpm play-achievements zip` / `ids <file.xml>`
- Import approved art: `cd frontend && pnpm import-art [--partial] [--only hub]`
- Migrate the database / new migration: `make migrate` (`DATABASE_URL=... make migrate`) / `make migration m="add bot elo"`
- Run the backend tests against Postgres: `cd backend && TEST_DATABASE_URL=postgresql://... uv run pytest` (drops its tables)
- Compute the win-rate tables (~10 min): `make win-rates` (`ARGS="--format redonda --policy random"`, `--deals`, `--skip-envido`...; `DATABASE_URL=... make win-rates` for Neon)
- Record golden games for the bots' sim parity test (truco, escoba, chinchón): `make golden`
- Record Modo Fiesta table views per modifier for the UI tests: `make party-views` (after changing a view or a modifier)
- Load a game from a bug report (table menu > Informe de depuración): `cd backend && uv run python -m app.games.inspect report.json [--view SEAT | --logs]`
- Bots' sim throughput: `cd frontend && pnpm lab:bench`
- Bot lab: status, evaluate, tune, RL, Elo ratings (the `bot-lab` skill drives it): `cd frontend && pnpm lab status` (`pnpm lab eval <bot> --vs champion --hypothesis "..."`, `pnpm lab rl --iterations 20 --slug rl-x`, `pnpm lab deep --init champion --minutes 40` trains the champion's family, `pnpm lab habits` measures what each of the champion's habits is worth for the tutorial's champion lessons (run it after a promotion), `pnpm lab compare a,b` compares bots on held-out rivals too, `pnpm lab elo` rates every bot into notebook/ratings.md, `pnpm lab cfr --iterations 600000` trains the MCCFR table, `pnpm lab team eval socio-sheriff --vs local-sheriff --players 4`, `pnpm lab team elo --players 6` `pnpm lab team sweep --grid log` and `pnpm lab team gap` (the coordination gap to a clique oracle) for 2 v 2 / 3 v 3, `pnpm lab team roster --units 400` rates every table team bot into teamRoster.json; a team is a lineup `a+b+c` of `<core>@<layer>` bots; `pnpm lab human new <slug>` / `move <slug> <move>` / `review <slug>` plays the champion by hand)
- Escoba and chinchón bot lab: list, evaluate, tune, Elo into the setup grid: `cd frontend && pnpm games-lab <escoba|chinchon> bots` (`eval heur --vs dificil [--metric mano]`, `tune heur --metric mano --units 800` (a space in `lib/<game>/lab/spaces/`; the best on a fresh seed are saved in `lib/<game>/lab/notebook/bots/`), `elo --units 400` rewrites `lib/<game>/bots/roster.json` and `lib/<game>/lab/ratings.md`)
- Read the logs (backend + frontend, JSON lines): `tail -f data/logs/app.jsonl` (`LOG_LEVEL=DEBUG` adds polling; browser debug entries such as beats stay in `window.__trucoLogs`)

Run Python through uv (`cd backend && uv run ...`) and JS through pnpm (`cd frontend && pnpm ...`). Never use pip or npm.

## Deploy (Vercel)

Step-by-step guide for people: `docs/deployment.md` (keep it in sync with this section). One Vercel project from the repo root with two services (`vercel.json`, Vercel services): `frontend` (root `frontend/`, Vite preset, the static SPA in `build/` with an `index.html` fallback) serves `/*`, and `backend` (root `backend/`, FastAPI preset, `app.main:app`) serves `/api/*` and sees the full path, so routes keep their `/api` prefix. Neither calls the other server-side (the browser calls `/api` on the same domain). The frontend's one binding (`BACKEND_URL`) is only for `vercel dev`, where `/api` requests reach the Vite dev server and its proxy needs the backend's random port. Python dependencies come from `backend/pyproject.toml` + `uv.lock`, the version from `backend/.python-version`. The database is the Neon project linked in `.neon`, declared in `neon.ts` (Postgres only, free tier; `neon deploy` applies it). Env vars in Vercel (Preview and Production): `DATABASE_URL` (the Neon branch's pooled Postgres URL), `STATE_KEY` (required: signs the stored game state, `openssl rand -base64 32`), `LOG_FILE=false`, `LOG_FORMAT=json`. The site is private, behind Vercel's login (`docs/adr/2026-12-26-the-website-is-private.md`). The analytics tables come from `DATABASE_URL=<pooled URL> make win-rates`, run by hand. Never point `TEST_DATABASE_URL` at the `production` branch: the suite drops its tables (use `neon checkout dev --create`). The schema is versioned with Alembic (`backend/migrations/`): `make migration m="..."` after changing a model, review it, and `make test` fails if models and migrations disagree. The local SQLite migrates on first use; production builds run `python -m app.db migrate` (`backend/vercel-build.sh`), previews never do (they share the production database).

**Deploys:** only a version tag deploys (`docs/adr/2026-12-23-deploy-on-version-tags.md`): pushing `v1.4.0` on a commit of `main` makes `.github/workflows/release.yml` move the `production` branch to it, and Vercel's GitHub integration deploys that branch to production (after the migrations). Pull requests and merges to `main` deploy nothing, and there are no automatic previews (`git.deploymentEnabled` in `vercel.json`). Don't tag a release or push to `production` unless asked. `ci.yml` only runs the checks (ruff with bandit's `S` rules, pyright on `backend/app`, pytest and vitest with coverage floors, svelte-check, prettier, build, with the API types generated first) on PRs and `main`, with no credentials. `audit.yml` checks the shipped dependencies for advisories (lockfile PRs, `main`, weekly); dependency updates are made by hand (no Dependabot). App secrets (`DATABASE_URL`, `STATE_KEY`) live only in Vercel. There is no IaC: Vercel and Neon are configured in their dashboards (`neon.ts` for Neon).

## Working in parallel

Several branches are usually open at once, and each merges `main` again whenever another one lands. So nothing they all write to may be one shared line or list (`docs/adr/2026-12-23-one-file-per-entry.md`):

- An entry in a log is a file of its own: a UI decision, an ADR. Name it by date and subject, never by the next number, and don't add it to an index.
- Don't retype the list of games in prose, docstrings or docs: a new game adds files, and edits none that another one does (`docs/adding-a-game.md`). Say what is only about one game in that game's files: `.claude/rules/<game>.md`, `docs/api/<game>.md`.
- In these instruction files, one sentence per line, and lists instead of padded tables (one long cell realigns every row).
- In a list that has to be shared, put a new entry in its place in the order, not at the end.
- When `main` conflicts in a generated file, don't merge it by hand: take either side, finish the merge and generate it again (`pnpm-lock.yaml`: `pnpm install`; `uv.lock`: `uv lock`).

## Rules

1. **Engine changes need tests** in `backend/tests/truco/`, citing the rule they cover.
   Features not implemented yet are marked `TODO` in the module docstrings.
   New rules must state which mode(s) they apply to and be tested in each.
2. **After changing any API route or model, run `make gen-api`.** The frontend uses the generated types in `frontend/src/lib/api/schema.d.ts`, which isn't in git (`make install` and `make lint` generate it too).
   Never edit that file by hand.
3. Response models are `*Read` classes in `app/models.py`. Table models are not returned directly when a Read model exists.
4. Add tests with every backend change. For API tests, use the `client` fixture, which runs against a temporary DATA_DIR.
   Run `make lint test` before calling a task done.
5. A hook auto-formats edited files (ruff for backend, prettier for frontend), so don't hand-format.

## Skills

Use these project skills (in `.claude/skills/`) for common tasks:

- `add-endpoint`: add an API endpoint
- `add-page`: add a UI page
- `run-dev`: start, verify and debug the app locally
- `bot-lab`: improve the client-side bots (status, ideate, build, evaluate, tune, verdict, promote)

See also `backend/CLAUDE.md`, `frontend/CLAUDE.md` and `.claude/rules/`.
