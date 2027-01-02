---
paths:
  - "frontend/src/lib/local/**"
  - "backend/app/games/local.py"
  - "frontend/src/service-worker.ts"
  - "frontend/src/lib/precache.ts"
  - "frontend/scripts/pyodide.mjs"
  - "backend/browser/**"
---

# Offline games

A game where every person is on this device (one against bots, or several sharing it) runs in the browser: the backend's own Python in Pyodide, in a Web Worker. Once the page has loaded it needs no network.

- Its id starts with `local.`. The API client sends its requests to the worker (`lib/local/localTable.ts`), and `LocalTables` (`app/games/local.py`) answers with the server's JSON. So the table, the polls and the bots are the same.
- It is saved in localStorage after every change, as a pickle, and only the last few games are kept.
- **What is shipped to the browser never imports FastAPI, SQLModel or the database** (`tests/test_local.py`).
- A game's code is imported when it is first played, so a new game adds nothing to the wait of the others (`docs/adr/2026-12-23-the-browser-loads-only-the-game-it-plays.md`).

## Pyodide and its snapshot

- `pnpm pyodide` (run by `pnpm dev` and `pnpm build`) puts Pyodide in `static/pyodide/`, gitignored, with a snapshot of a Python that has already imported every game (`docs/adr/2026-12-23-the-games-are-in-the-snapshot.md`). The snapshot only saves time: `pnpm dev` starts without it, so it runs the code as it is.
- A snapshot can't hold compiled libraries, so `backend/browser/pydantic.py` stands in for pydantic. It raises on what it doesn't have: add it, and `tests/test_browser_pydantic.py` compares the two on every game.
- Everyone starts from the same snapshot: the worker sets again what must differ (`random`), and nothing secret may be in it.

- **The app has it in one file** (`packEngine`, `engine.zst`), with only its games and made with `PYTHONOPTIMIZE=2`: `assert` does nothing there.

## The service worker (`src/service-worker.ts`)

- It caches the app, the art and Pyodide for offline use, a few files at a time, and copies what didn't change from the last deploy (`lib/precache.ts`, `docs/adr/2026-12-23-a-new-version-installs-quietly.md`). It does nothing in `pnpm dev`.
- Pages are network first. It never caches the API but for what the setup page reads, nor the music.
- What is heavy and rarely used waits until it is used (`onDemand`).
