---
paths:
  - "frontend/src/lib/local/**"
  - "frontend/src/lib/*/offline.ts"
  - "backend/app/games/local.py"
  - "frontend/src/service-worker.ts"
  - "frontend/src/lib/precache.ts"
  - "frontend/scripts/pyodide.mjs"
  - "backend/browser/**"
---

# Offline games

A game where every person is on this device (one against bots, or several sharing it) runs in the browser. Once the page has loaded it needs no network.

- **Two kinds of engine.** A game with a `lib/<id>/offline.ts` has it in TypeScript, in the page (`lib/local/game/`). The rest run the backend's own Python in Pyodide, in a Web Worker.
- Its id starts with `local.`. The API client sends its requests to `lib/local/localTable.ts`, and the engine (`game/tables.ts`, or `app/games/local.py` in the worker) answers with the server's JSON. So the table, the polls and the bots are the same.
- It is saved in localStorage after every change, as its engine writes it (JSON with a `game`, or a pickle), and only the last few games are kept.
- **What is shipped to the browser never imports FastAPI, SQLModel or the database** (`tests/test_local.py`).
- A game's code is imported when it is first played, so a new game adds nothing to the wait of the others (`docs/adr/2026-12-23-the-browser-loads-only-the-game-it-plays.md`).

## An engine in TypeScript

- `platform.ts` is `app/games/platform.py` for the tables of one device, `tables.ts` is `local.py`, and the game's `offline.ts` says its routes.
- **Chance, the clock, tokens and the log come only from `luck`** (`luck.ts`), never from `Math.random` or `Date.now`: that is how a test plays the same game as Python.
- **Every class that a game holds is registered with `saved("name", Class)`**, and neither the name nor a field may change while somebody has a game saved. No functions in them.
- Its imports are relative and end in `.ts`, and its classes have no parameter properties, so that plain Node runs it.
- **To move another game:** write its `experiments/golden_<game>_tables.py` (what its players do; the rest is in `golden_tables.py`), add it to `make golden`, and port it until its `golden.test.ts` replays every table.
  If its bots have a complete `sim/`, the table is built on it, as escoba's and chinchón's (and conga's, on chinchón's).
- To see what differs: `cd backend && PYTHONPATH=.. uv run python -m experiments.golden_<game>_tables --full DIR`, and then `GOLDEN=DIR pnpm vitest run src/lib/<game>/engine/golden.test.ts`.
- The Python of a game that has moved is frozen, for online play: no new features, and a rule changes in both.

## Pyodide and its snapshot

- `pnpm pyodide` (run by `pnpm dev` and `pnpm build`) puts Pyodide in `static/pyodide/`, gitignored, with a snapshot of a Python that has already imported every game (`docs/adr/2026-12-23-the-games-are-in-the-snapshot.md`). The snapshot only saves time: `pnpm dev` starts without it, so it runs the code as it is.
- A snapshot can't hold compiled libraries, so `backend/browser/pydantic.py` stands in for pydantic. It raises on what it doesn't have: add it, and `tests/test_browser_pydantic.py` compares the two on every game.
- Everyone starts from the same snapshot: the worker sets again what must differ (`random`), and nothing secret may be in it.

- **The players' app has none of it** while every game it opens has its engine in TypeScript (`needsPython`, `scripts/left-out.ts`). The developers' app has it in one file (`packEngine`, `engine.zst`), with only its games and made with `PYTHONOPTIMIZE=2`: `assert` does nothing there.

## The service worker (`src/service-worker.ts`)

- It caches the app, the art and Pyodide for offline use, a few files at a time, and copies what didn't change from the last deploy (`lib/precache.ts`, `docs/adr/2026-12-23-a-new-version-installs-quietly.md`). It does nothing in `pnpm dev`.
- Pages are network first. It never caches the API but for what the setup page reads, nor the music.
- What is heavy and rarely used waits until it is used (`onDemand`).
