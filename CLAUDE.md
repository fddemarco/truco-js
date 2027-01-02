# Ignitro

A webapp of table games: truco first, with an RL-powered bot, and many more beside it.
**Ignitro** is the app's name for players (`APP_NAME`); truco is one game, and the identifiers that keep its name stay (ADR 0021).

- **backend/**: FastAPI (Python 3.12, uv) and the games' engines, in pure Python.
- **frontend/**: SvelteKit SPA (Svelte 5, TypeScript, Tailwind v4), with client-side bots and one-player games.

## Where things are written

Each fact has one home. Read the one you need, and change it in the same pull request as the code.

| What | Where |
| --- | --- |
| What holds for everything | this file, `backend/CLAUDE.md`, `frontend/CLAUDE.md` |
| One game, or one part of the app | `.claude/rules/<name>.md`: loaded by itself when a file it is about is read; `ls .claude/rules` |
| What a file does | its own header comment, never a list in a doc |
| Which word we use for each thing, and what it means | `docs/vocabulary.md`: read it before naming something |
| A game's rules (the spec) | `docs/rulebook-<game>.md`; truco's other versions, `docs/truco-variants.md` |
| The files every game has, and how to add one | `docs/adding-a-game.md` |
| The API | `docs/api.md`, and a game's own routes in `docs/api/<game>.md` |
| How the UI looks and behaves | `docs/table-design.md`: read it before changing the UI |
| What a game needs to be at truco's standard, and what is left for the next ones | `docs/next-games-ux.md` |
| Deploying, the Android app, making art | `docs/deployment.md`, `docs/android.md`, `docs/art-prompts.md` |
| Truco's story mode, and the script of its comics | `docs/story-mode.md`, `docs/story-script.md`; Novice's, still a plan: `docs/novice-story.md`, `docs/novice-songs.md`, `docs/novice-script.md`, `docs/novice-look.md` |
| Whose it is, and the licences of what others made | `LICENSE`, `docs/licensing.md`: read it before adding a package, a sound, a font or a picture |
| Voice, camera and the offline tools | `docs/experiments.md` |
| Why something is the way it is | `docs/adr/` (architecture) and `docs/ui-decisions/` (UI) |

**When two of them disagree:** the code and its tests say what the app does, and a rulebook says what a rule should be.
The decision logs and the bot lab's notes are history: true on their date, not kept up to date. Fix the document that is wrong.

## How it works

```
UI ──/api──▶ FastAPI ──▶ SQLite (local) | Postgres (Neon)   only with the `online` flag, off today: not deployed
 ├─ truco on this device: its engine in TypeScript, in the browser
 ├─ the other games on this device: the same Python, in the browser (Pyodide)
 └─ client-side bots and one-player games: TypeScript, in the browser
```

- **The API is stateless** (made for Vercel serverless functions): each request loads the game and saves it, and clients poll.
  No background threads, in-process caches of game state, streams or local-disk state.
- **The engines and `app/games/` run in the browser too:** they never import FastAPI, SQLModel or the database.
- **The games are moving to TypeScript**, one at a time: one with a `lib/<id>/offline.ts` has moved. Its table in Python is then frozen (ADR `2027-01-02-trucos-table-is-in-typescript.md`).
- **An online game starts as a room** at the game's own link (ADR 0011, 0012).
- **Truco has two rule modes:** strict (tight rules, for bots) and interactive (a real table, with the engine as referee).
  Each is played in five formats: `rulebook` and `full_table` (3 v 3), `pairs_pica_pica` and `pairs` (2 v 2), `pica_pica` (1 v 1).
- **A game registers itself** with files of agreed names. Never write a list of the games, nor an `if` per game, in shared code or in a doc: what one game needs is a field of its entry or a file in its folder.
- **One-player games** are TypeScript only, with no route or Python engine (ADR 0013).
- **Two builds:** the site (the developer build, private, with `/dev`) and the Android app (the user build: truco, offline, with a shop).
  What each has is in `lib/flags.ts` and `lib/published.json`, and what is off isn't in its files (`scripts/left-out.ts`). A feature that not everyone should have gets a flag, never a page of its own.

## Rules

1. **The rulebook is the spec.** Check the rule before changing an engine, cite its number in the code (`(15.1)`), and test it, in each mode it applies to.
2. **Every backend change has tests.** After changing a route or a model, run `make gen-api`; never edit `schema.d.ts`.
3. **Everything with a single version is in English:** code, ids, file names, routes, docs, comments and `/dev`. What a player reads is written in both, whole in Spanish and whole in English.
   Only these words stay in Spanish everywhere: truco, retruco, vale cuatro, envido, real envido, falta envido, flor, contraflor, al resto, quiero, no quiero, son buenas, pica-pica, ancho, and the games escoba, chinchón, conga, burako and generala (ADR `2027-01-02-english-is-the-language-of-the-code.md`).
4. **Every architectural decision gets an ADR** in its pull request (`docs/adr/README.md`): wide impact, global effect or hard to change. A UI decision goes in `docs/ui-decisions/`, never in the ADRs.
5. **Nothing that every branch writes to:** an entry in a log is a dated file of its own, listed nowhere. In a list that has to be shared, put the new entry in its place, not at the end.
6. **Writing these docs:** one sentence per line, lists instead of wide tables. Say what crosses files, what surprises and why; leave out what the code or a file's header already says.
7. Run `make lint test` before calling a task done. A hook formats the files you edit.
8. Python through uv, JavaScript through pnpm. Never pip or npm.
9. Don't tag a release or push to `production` unless asked: a version tag deploys.
10. When `main` conflicts in a generated file, take either side, finish the merge and generate it again (`pnpm install`, `uv lock`).

## Commands

- `make install`, `make dev` (API :8000, UI :5173; `HOST=0.0.0.0` to play across the network), `make help` for the rest.
- `make test` (`test-api`, `test-web`), `make lint`, `make fmt`, `make coverage` (with CI's floors).
- CI runs only the tests that a change can affect, and a release runs them all. `tools/affected.py` picks them by their imports: its header says what a test must do when what it needs isn't an import.
- `make gen-api`: the frontend's API types. `make migration m="..."` and `make migrate`: the database.
- `make golden`: record the games the TypeScript ports must replay, after changing the engine of truco, escoba or chinchón. `make shop-prices`: after changing what something costs or pays in matchsticks.
- Logs: `data/logs/app.jsonl` (JSON lines, backend and browser). `data/` is local and gitignored; `make clean` deletes it.
- A bug report (table menu > Report de debug, in the developer build): `cd backend && uv run python -m app.games.inspect report.json [--view SEAT | --logs]`. Truco's state: `cd frontend && pnpm inspect-report report.json`.
- What only one part needs (bot labs, art, music, words...) is in its rule file. The offline tools are listed in `docs/experiments.md`.
- Skills: `run-dev`, `add-endpoint`, `add-page`, `bot-lab`.
