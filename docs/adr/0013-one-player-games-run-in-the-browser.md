# 0013. One-player games run entirely in the browser

- **Status:** Accepted
- **Date:** 2026-12-22
- **Pull request:** #99

## Context

The app is adding games for one person, starting with mahjong solitaire and a solitaire with the Spanish deck. Every game so far is a table: several seats, hidden hands, bots, people on other devices. Those need the server as the referee, or its Python code in the browser through Pyodide when everyone is on one device, and a `TableGame`, a `GameKind`, a room and polling around it.

A one-player game has none of that. Nobody else plays, so there is nobody to hide a card from or to cheat, and nothing to keep in step. It does need quick answers: a mahjong hint plays hundreds of random games to the end, and a tap should show at once.

## Decision

- **A one-player game is TypeScript in the browser, with no backend part.** Its rules are a plain module in `frontend/src/lib/<game>/` that imports no UI, the only engine it has. It gets no `GameKind`, `TableGame`, route or database row, and doesn't use Pyodide.
- **Its state is kept on the device,** in localStorage, saved after every move and checked when read back (`frontend/src/lib/solo/save.ts`): the game being played, its records and its options.
- **It is played at `/<game>/play`,** not `/play/<id>`: there is one game at a time and no link to share.
- **The rest of its section is every game's:** the hub tile, the home, the lessons, the rules page and the table menu.

## Options considered

- **A Python engine beside the others, played through Pyodide:** one place for every engine, but the first game waits for about 10 MB of Pyodide, each move crosses a worker, and the hint search would be too slow. The reason the engine is Python, sharing it with the server's referee and the bots, isn't there.
- **A `TableGame` with one seat, on the server:** the games would follow a player across devices, but each tap would be a request, on a hosting plan counted by requests (ADR 0008), and it wouldn't work offline.
- **TypeScript in the browser** (chosen).

## Consequences

- One-player games work offline and cost the server nothing.
- Games and records stay on one device: clearing the browser's data loses them. An online ranking would need the server to replay a game from its deal and moves, so a game keeps both.
- The rule that the Python engine is the spec holds for table games only. A one-player game's spec is its rules document and its tests.
- If a one-player game ever gets rivals (a race on the same deal), it becomes a table game and needs a Python engine. That would be a new decision.
