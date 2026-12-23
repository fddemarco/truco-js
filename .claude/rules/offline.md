---
paths:
  - "frontend/src/lib/local/**"
  - "backend/app/games/local.py"
  - "frontend/src/service-worker.ts"
  - "frontend/src/lib/precache.ts"
  - "frontend/scripts/pyodide.mjs"
---

# Offline games

- **Offline games** (`frontend/src/lib/local/`, `backend/app/games/local.py`): a game where every human plays on this device (one human against bots, or local multiplayer) runs in the browser, with the backend's own Python game code in Pyodide (a Web Worker), so it needs no network once the page has loaded.
  Its id starts with `local.`; the API client sends its requests to the worker, which answers with the same JSON as the server, so the table, polling and client-side bots are unchanged.
  The game is kept in localStorage after every move. A service worker (`frontend/src/service-worker.ts`) caches the app, the art and Pyodide, a few files at a time and copying the unchanged ones from the last deploy (`frontend/src/lib/precache.ts`, docs/adr/2026-12-23-a-new-version-installs-quietly.md).
  `pnpm pyodide` (run by `pnpm dev` and `pnpm build`) puts Pyodide and the pydantic wheels the backend locks in `uv.lock` in `frontend/static/pyodide/` (gitignored), with a snapshot of a Python already started and the bytecode of the sources, which only save time (docs/adr/2026-12-23-the-engine-starts-from-a-snapshot.md).
  Every player's engine starts from the same snapshot: state from the standard library that must differ between them (`random`) is set again in the worker's `BOOT`.
  The Python code shipped to the browser must not import FastAPI, SQLModel or the database (`tests/test_local.py` checks it).
  It imports a game's code when that game is first played, so a new game adds nothing to the wait of the others (`docs/adr/2026-12-23-the-browser-loads-only-the-game-it-plays.md`).
  Online games still go through the server.

## Backend

- `backend/app/games/local.py`: offline games: LocalTables answers the game routes' requests in memory (in the browser, through Pyodide;
  ids `local.…`), the same JSON as the API; dump/restore pickle a game for the page's localStorage.
  Imports no web or database code

## Frontend

- `frontend/src/lib/local/`: offline games: server.ts (LocalTable: answers the API requests of `local.…` games through the worker, saves each game in localStorage after every change (LOCAL_KEEP most recent) and restores it on the first request after a reload;
  localGamesAvailable starts the engine, warmLocalTable does it from a game's home (PlayButtons)), worker.ts (Pyodide in a module worker: loads the parts listed in /pyodide/engine.json (engine.ts), bundles backend/app's Python sources, writes the word game's dictionaries, stubs structlog, runs app/games/local.py), protocol.ts (their messages).
  The api client routes `local.` games there and falls back to it for the presets and canto points when the server can't be reached;
  table/create.ts creates a game there when every human is on this device, else on the server
