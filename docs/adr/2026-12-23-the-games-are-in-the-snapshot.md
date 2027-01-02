# The games are in the engine's snapshot, and the browser doesn't use pydantic

- **Status:** Accepted; for truco, superseded by [its table is in TypeScript](2027-01-02-trucos-table-is-in-typescript.md)
- **Date:** 2026-12-23

## Context

A game against bots, or shared on one device, runs the backend's Python in the browser (Pyodide). It started from the memory of a Python that had already started (`2026-12-23-the-engine-starts-from-a-snapshot.md`, which this replaces), but the games couldn't be in that memory: they import pydantic, whose core is a compiled library, and Pyodide's snapshots don't support those. So every start still loaded pydantic and imported the game. Pressing Start at once took 1.4 s on a computer, and phones are several times slower.

The game code uses little of pydantic: models, `Field` limits, a few types, `model_validate` and `model_dump`.

## Decision

- **In the browser, `backend/browser/pydantic.py` stands in for pydantic.** It is plain Python and covers only what the schemas use. Anything else raises. The server always runs the real pydantic.
- **The build's snapshot has every game imported** and its models worked out (`frontend/scripts/pyodide.mjs`). Starting is loading it and drawing a new random seed.
- **Without the snapshot, the worker runs the sources,** which are still shipped, and logs `engine.slow_start`. `pnpm dev` always does, so an edit to the game code shows.
- **Pyodide's files and the snapshot sit in folders named by a hash of what they are made from,** cached for a year.
- **`backend/tests/test_browser_pydantic.py` keeps both the same:** it plays every game with each of them, with the same luck, and compares every answer. It also compares what they say of thousands of altered requests.

## Options considered

- **Port the games to TypeScript:** nothing to start and about half the install, but it is about 26,000 lines of Python to rewrite, and two copies of every rule until the server moves too.
- **Another library:** msgspec is compiled too. attrs with cattrs isn't, but every game's schemas would have to be rewritten, and FastAPI needs pydantic on the server.
- **A newer pydantic:** we are on the newest line, and every 2.x has the compiled core.
- **Play these games on the server:** no engine, but no offline games, and more function calls (ADR 0008).

## Consequences

- Measured on a computer, on a production build with the files already downloaded: pressing Start at once takes 0.5 s instead of 1.4 s, and a reload in the middle of a game 0.8 s instead of 1.5 s.
- A version that changes any game's code makes each device download the snapshot again: 8.5 MB, where it was about 1 MB. One that doesn't, downloads none of it. The whole install is about 2 MB smaller.
- The build fetches nothing from PyPI any more.
- A new game adds a little to the snapshot, not to the wait. `2026-12-23-the-browser-loads-only-the-game-it-plays.md` still matters when the engine starts without it.
- A schema that uses something new of pydantic needs it added to the stand-in: the tests fail until it is.
- A game saved with the real pydantic opens with the stand-in, because both are pickled the same way.
- The snapshot is bigger than the memory Pyodide starts with, so the worker makes it grow first (`fit`, `frontend/src/lib/local/worker.ts`). That, like snapshots, is outside Pyodide's public interface: when updating it, start an offline game on a production build and check that `engine.slow_start` isn't in the log.
- Never put anything secret where the snapshot is made: whatever that Python has in memory is published.
