# The browser loads only the game it plays

- **Status:** Accepted
- **Date:** 2026-12-23

## Context

A game against bots runs the backend's own Python in the browser. Starting it imported the code of every table game, whichever was played, because the catalogue imports every `app/games/<id>/entry.py` it finds (`2026-12-23-games-register-themselves.md`) and the offline tables read it when they load.

So every game added made all the others start later. The game code took 1.1 s to import with 4 games, and 1.7 s with 16 (on a computer, without the bytecode of `2026-12-23-the-engine-starts-from-a-snapshot.md`). Phones are several times slower, and more games are coming.

## Decision

`catalogue.GAMES` still finds every game on disk, but it imports one only when its entry is first asked for.

- **In the browser,** the offline tables ask only for the game a request names. A saved game brings its own code when it is loaded.
- **On the server,** nothing changes: the API's routes and models are built from all the entries, so they are all imported as it starts.

## Options considered

- **Send the browser only the played game's files:** saves little, since the sources are small and are cached, and the offline tables would have to know what each game imports from the others.
- **Import the others in the background, after the game starts:** switching games would be faster by less than a tenth of a second, at the cost of work on the phone while someone plays.
- **Leave it, and rely on the bytecode:** the wait would still grow with each game.
- **Import on first use** (chosen).

## Consequences

- A new game adds nothing to how long the others take to start.
- The first partida of each game imports that game's code when it is created: under 0.1 s on a computer.
- Truco's code is always imported: the offline tables answer its shared routes.
- Code the offline tables import must not go over all the entries as it loads. `tests/test_local.py` checks which games are loaded after each request.
- A mistake in one game's entry no longer stops the others in the browser. The server and the tests still import them all.
