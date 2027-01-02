# A new version installs quietly behind the game

- **Status:** Accepted
- **Date:** 2026-12-23

## Context

The service worker keeps a whole copy of the app for offline play, one cache per deploy. Every deploy made each browser fill a new one the next time it opened the app, with every file (about 700) asked for at once, while its player was already at a table. Several versions a day reach production, so this ran often.

Measured on a build served at 25 to 60 Mb/s with the processor slowed four times, in the first 25 to 30 seconds of a truco game:

- A first visit downloaded 59 MB, and a visit after a deploy 31 MB. Two copies of the camera's face reader were 29 MB of the cache, for a feature that is off until the player turns it on.
- A rival's card, first asked for as it was played, took up to 0.5 s to arrive. Its flight lasts 0.3 s, so it flew blank.
- Art was looked up ignoring its `?v=`, which makes the browser go through the whole cache: five times slower than an exact match with 706 files.

## Decision

- The worker asks for four files at a time, and takes from the last deploy's cache the built files whose name (a hash of their contents) hasn't changed.
- The camera's face reader isn't part of the copy. It is cached the first time it is used, and carried over to later versions for whoever has it.
- Files are kept and looked up by their path, without the query.
- A table fetches its deck when it opens, whatever the worker is doing, so no card depends on the cache to be on time (`frontend/src/lib/cardPreload.ts`).

## Options considered

- **Wait to install until no game is on screen:** the lightest for the player, but the worker can't tell reliably, and someone who only opens the app to play would never get the offline copy.
- **Cache everything only when it is used:** almost no download, but offline games would fail on the first card, sound or page not seen before. Offline play is the reason for the cache.
- **Only preload the deck:** fixes the blank cards, but the download still takes the connection and the processor from the game.

## Consequences

- In the same measurement, a first visit downloads 46 MB and a visit after a deploy 16 MB, and every card takes off with its picture loaded.
- The offline copy takes longer to be complete.
- The camera's signals need a connection the first time they are used on a device.
- Files in `static/` have no hash in their name, so each deploy still asks for them again. Pyodide (15 MB) is most of what is left.
- A heavy file that only an optional feature needs should be left out of the copy the same way (`onDemand` in `src/service-worker.ts`).
