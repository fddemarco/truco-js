# The offline engine starts from a snapshot

- **Status:** Superseded by [The games are in the engine's snapshot](2026-12-23-the-games-are-in-the-snapshot.md)
- **Date:** 2026-12-23

## Context

A game against bots, or shared on one device, runs the backend's Python in the browser (Pyodide). That engine starts from zero each time the app opens, and nothing can be dealt before it is on. It was the longest wait in the app: on a computer at full speed, 4.4 s, of which 2.3 s were Python itself starting and 1.6 s importing the game code of every game (180 files compiled from source each time). A phone takes several times longer. The engine only started on the setup screen, so whoever pressed Start at once waited for all of it, and so did a reload in the middle of a game.

The engine's files also had fixed names, so every deploy downloaded them again (15 MB).

## Decision

- **The build makes a snapshot:** the memory of a Python that has started and imported the standard library modules the game uses. The worker loads it instead of starting Python. It also ships the bytecode of the game code and of pydantic. `frontend/scripts/pyodide.mjs` makes both, with the same Pyodide run by Node.
- **Both only save time.** If one is missing or doesn't load, the worker starts the slow way and logs `engine.slow_start`. The sources are still shipped, and Python uses a file of bytecode only if it was made from that very source.
- **The random seed is drawn again after loading.** Everything in the snapshot is the same for every player, the state of `random` included: without a new seed, everyone would be dealt the same cards.
- **The engine starts on a game's home**, once the page has settled, not on its setup screen.
- **Its files sit in folders named by a hash of their contents**, cached for a year and copied from one deploy's cache to the next.

## Options considered

- **Only start it earlier:** hides the wait from whoever takes a few seconds to choose, but not on a reload or on a slow phone.
- **Pydantic and the games in the snapshot too:** would save most of what is left, but pydantic's core is a compiled library that Pyodide's snapshots don't support, and the snapshot (7 MB) would change with every deploy.
- **Start games on the server while the engine loads:** no wait on a first visit, but those games would need a connection to the end and cost function calls (ADR 0008).
- **Port the games to TypeScript:** no engine to start, but two copies of every game's rules.

## Consequences

- Measured on a computer at full speed: pressing Start at once takes 2.6 s instead of 5.6 s, after four seconds of choosing 0.2 s instead of 0.5 to 1.7 s, and a reload in a game 2 s instead of 5 s.
- A deploy that changes nothing of the engine doesn't download it again: 0.3 MB for one with no changes at all.
- The first visit on a device downloads 8 MB more. On a slow connection it takes as long as before, since the download is what it waits for.
- Snapshots are a private option of Pyodide (`_makeSnapshot`, `_loadSnapshot`): when updating Pyodide, start an offline game on a production build and check that `engine.slow_start` isn't in the log.
- Never put anything secret where the snapshot is made: whatever that Python has in memory is published.
- Each new game still adds to what is imported at the start. If it grows again, import only the game being played.
