# Truco's table is in TypeScript, and the app has no Python

- **Status:** Accepted
- **Date:** 2027-01-02

## Context

A game on one device ran the backend's Python in the browser, with Pyodide (`2026-12-23-the-games-are-in-the-snapshot.md`).
The Android app plays only truco, and a quarter of its web files were that engine.
Python also makes every change of a rule cross two languages: truco's bots already play on a TypeScript port of the strict rules.
The backend isn't deployed, and training doesn't need it: the bots that learn do it in Node, and the backgammon net's training was as fast there as with numba.

## Decision

- **Truco's rules, its server bots and its table session are in TypeScript** (`frontend/src/lib/truco/engine/`), in the page and not in a worker.
- **It answers the API's own requests with the same JSON**, behind `lib/local/localTable.ts`, so nothing on screen changes.
- **A game moves by having an `offline.ts`** in its folder. Nothing lists which ones have moved, and the rest go on in Pyodide.
- **A build whose open games have all moved has no Python** (`needsPython`, `scripts/left-out.ts`): the players' app, today.
- **Recorded games keep both engines equal** (`experiments/golden_tables.py`). Chance, the clock and the tokens are fixed the same way on both sides, and every answer and log line has to be the same.
- **Truco's Python table is frozen:** no new features. It stays for online play until the server moves or goes.
- The rest will move one at a time, each in its own pull request, and then Pyodide goes from the site too.

## Options considered

- **Keep Python for everything:** no work, and no second copy of the rules. But the app stays heavier and every rule stays in two languages for good.
- **Build the table over the bots' sim:** it is strict only, without flor, claims or lies, and made of small ints for speed. They stay two: one is fast, the other is complete.
- **Compile the Python (Cython, mypyc) to WebAssembly:** it still needs Python's runtime.
- **Write the engine again with tests of its own, and no recordings:** the differences that matter are in corners that nobody thinks of testing.
- **A worker for it too:** a move takes a few milliseconds, so it would only add a way to fail.

## Consequences

- The players' app loses Pyodide: 21 MB of web files instead of 28, and `LIMIT` goes down from 30 to 23.
- Truco opens at once: there is no engine to start.
- While truco's Python is there, a change of its rules is made twice: `make golden`, and then the TypeScript until its test passes.
- A saved truco is JSON with a name per class (`lib/local/game/saved.ts`). Those names, and the fields, have to keep loading. With six people on one device it reaches 1.1 million characters, of the five or so that a browser keeps; against bots, a quarter of a million.
- A truco that Python saved still opens on the site. The app can't open one, so a match left halfway before the update is lost there, and the story deals it again.
- Bug reports of truco are read with `pnpm inspect-report`, and the others with `app.games.inspect`.
- The site still has Pyodide, for the other games.
