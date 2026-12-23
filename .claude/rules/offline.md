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

- **Offline games** (`frontend/src/lib/local/`, `backend/app/games/local.py`): a game where every human plays on this device (one human against bots, or local multiplayer) runs in the browser, with the backend's own Python game code in Pyodide (a Web Worker), so it needs no network once the page has loaded.
  Its id starts with `local.`; the API client sends its requests to the worker, which answers with the same JSON as the server, so the table, polling and client-side bots are unchanged.
  The game is kept in localStorage after every move. A service worker (`frontend/src/service-worker.ts`) caches the app, the art and Pyodide, a few files at a time and copying the unchanged ones from the last deploy (`frontend/src/lib/precache.ts`, docs/adr/2026-12-23-a-new-version-installs-quietly.md).
  `pnpm pyodide` (run by `pnpm dev` and `pnpm build`) puts Pyodide in `frontend/static/pyodide/` (gitignored), with a snapshot of a Python that has already imported every game, which only saves time (docs/adr/2026-12-23-the-games-are-in-the-snapshot.md). `pnpm dev` starts without it, so it always runs the code as it is.
  A snapshot can't hold compiled libraries, so `backend/browser/pydantic.py` stands in for pydantic there. If a schema uses something of pydantic it doesn't have, it raises: add it, and `tests/test_browser_pydantic.py` compares both on every game.
  Every player's engine starts from the same snapshot: state from the standard library that must differ between them (`random`) is set again by the worker (`worker.ts`), and nothing secret may be in it.
  The Python code shipped to the browser must not import FastAPI, SQLModel or the database (`tests/test_local.py` checks it).
  It imports a game's code when that game is first played, so a new game adds nothing to the wait of the others (`docs/adr/2026-12-23-the-browser-loads-only-the-game-it-plays.md`).
  Online games still go through the server.

## Backend

- `backend/app/games/local.py`: offline games: LocalTables answers the game routes' requests in memory (in the browser, through Pyodide;
  ids `local.…`), the same JSON as the API; dump/restore pickle a game for the page's localStorage.
  Imports no web or database code
- `backend/browser/`: Python for the browser only, not the server's: boot.py (stubs structlog and makes the LocalTables), pydantic.py (the stand-in)

## Frontend

- `frontend/src/lib/local/`: offline games: server.ts (LocalTable: answers the API requests of `local.…` games through the worker, saves each game in localStorage after every change (LOCAL_KEEP most recent) and restores it on the first request after a reload;
  localGamesAvailable starts the engine, warmLocalTable does it from a game's home (PlayButtons)), worker.ts (Pyodide in a module worker: starts from the snapshot named in /pyodide/engine.json (engine.ts), or from backend/app's Python sources, which it bundles; writes the word game's dictionaries), protocol.ts (their messages).
  The api client routes `local.` games there and falls back to it for the presets and canto points when the server can't be reached;
  table/create.ts creates a game there when every human is on this device, else on the server
