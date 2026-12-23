# Games register themselves

- **Status:** Accepted
- **Date:** 2026-12-23

## Context

Five games are about to be written at once, each on its branch. A new table game had to add itself to about twenty shared places: `GameKind`, the unions of create requests, room options and views, a `match` per game for creating a table and for its room, the offline tables' routes, the offline worker's list of sources, `main.py`, the API docs' tags, the hub's catalogue, the setup screens, the page at `/play/<id>`, the matchbox labels, the arcade colours, both files of texts, and six shared tests with a row per game.

Of the 53 merges with conflicts in the history up to #122, 32 would remain with one file per log entry (`2026-12-23-one-file-per-entry.md`), and 14 of those are between games built at the same time. The generated `schema.d.ts` conflicted in 12.

## Decision

A game is a set of files of its own with agreed names, and the app finds them. There is no list of games to edit.

- **Backend:** `app/games/<id>/entry.py` has an `ENTRY`, a `GameEntry` with the game's models, session and what a room needs of it. `app/games/catalogue.py` imports every `*/entry.py` it finds on disk, on the server and in the browser's Python alike. The routers, the unions, the API docs' tags, rooms and offline tables are built from that. A game's id is a plain string, its package's name; the `GameKind` enum is gone.
- **Frontend:** `lib/<id>/entry.ts`, `messages.ts`, `label.ts`, `setup.ts`, `table.ts` and `guide.ts`, each read with `import.meta.glob` at build time. The keys of a game's texts reach `t` by declaration merging (`interface GameMessages`), so a mistyped key is still a type error.
- **Tests:** what the tests of every game need to play one is in that game's folder (`tests/<id>/sample.py`, `lib/<id>/sample.ts`). A missing file fails a test that names it.
- **`schema.d.ts` leaves git.** It is generated from the API by `make gen-api`, which `make install`, `make lint` and CI run. Only the type check reads it: the build and the tests don't.

The steps to add a game are in `docs/adding-a-game.md`.

## Options considered

- **Keep the lists, sorted, with a game per line:** two games next to each other in the order still conflict, and three of the five now being written start with the same letters as others.
- **A script that writes the lists from the folders:** plain imports, easy to follow, but the generated files are again what every branch changes.
- **Decorators that register a class when it is imported,** as Modo Fiesta's modifiers do: something still has to import each module, which is the list again.
- **Keep `schema.d.ts` in git and regenerate it on a conflict:** GitHub still marks the pull request as conflicted, and each merge of another game needs a commit by hand.
- **Find the files** (chosen).

## Consequences

- Two games can be added at once without touching a common line. `tests/test_catalogue.py` copies a game under another name, with no other file changed, and plays it through the API's schema, a room and the offline tables.
- What the unions are made of is only known when the app runs, so pyright sees `RoomOptions` and `AnyView` as `Any`. The routes, the OpenAPI schema and the frontend's types are as exact as before.
- The frontend's type check needs the backend's Python. After cloning, run `make install` (or `make gen-api`), or `svelte-check` can't find the types.
- A pull request no longer shows how the API's types change; `docs/api/` and the models do.
- Rooms and games stored before still load: the models that moved keep their old names in `room_schemas.py`, and a stored `GameKind` reads as the string it was. A new game adds nothing there.
- A file with the right name in the wrong folder registers a game. The tests check that ids and folders agree.
- Shared code must not ask which game it is: what one game needs becomes a field of the entry or a file in its folder.
