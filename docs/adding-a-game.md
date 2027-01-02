# Adding a game

A game is a set of files of its own. Nothing lists the games: the API, the browser's offline tables, the hub, the setup screens, the texts and the tests all look for these files, so two games added at once never touch the same line (`docs/adr/2026-12-23-games-register-themselves.md`).

`<id>` is the game's id: lowercase letters, the same everywhere (the folders, the API path, the `game` of a view). Copy the files of the game closest to yours: `naval` (two players, no cards), `domino` (sizes by format, partners), `canasta` (the English deck).

## A table game

### Backend

- `backend/app/<id>/`: the rules, in pure Python. It imports the shared decks (`app.cards`) and itself.
- `backend/app/games/<id>/schemas.py`: the models: seat setup, `<Id>Options` (with `game: Literal["<id>"] = "<id>"`), `<Id>RoomOptions` where the options need the number of `players`, `<Id>Create`, `<Id>Play`, `<Id>View`.
- `backend/app/games/<id>/session.py`: the `TableGame`, with `game = "<id>"`, and `config(body)` and `seats(body)`.
- **`backend/app/games/<id>/entry.py`**: `ENTRY = GameEntry(...)` (`app/games/entry.py`), which registers it: its models, its session, how many places its options make, and the line the API docs say of it.
- `backend/app/routers/<id>.py`: `router`, with its create and play routes.
- `backend/tests/<id>/`: the engine's, the bots' and the session's tests, and **`sample.py`**: `SAMPLE = Sample(...)` (`tests/samples.py`), what the tests of every game need to play yours (rooms, how it ends).
- `backend/tests/test_<id>_api.py`: its routes.

There is no list to add it to: not `GameKind`, `main.py`, `openapi.py`, `create.py`, `local.py`, the rooms, nor the offline worker.

### Frontend

In `frontend/src/lib/<id>/`, beside the game's own table, session, course and rules:

- **`entry.ts`**: `export default` a `GameEntry` (`lib/games.ts`): name, group, players, the art on its tile and, for a card game, the colours of its arcade paint.
- **`messages.ts`**: every text that is only this game's, `hub.<id>` included, in Spanish and English (`gameMessages`, and the `GameMessages` interface that makes them known to `t`).
- **`label.ts`**: `export default` the drawing printed on its matchbox, made with `lib/hub/press.ts`. Once it has a painted picture, **`painted.json`** says its shape and size.
- **`setup.ts`**: `export default` its `SetupGame`.
- **`table.ts`**: `export { default }` from the component that is its table at `/play/<id>`. It takes `gameId`, `game` and `onRoom`. Its floor, felt, panels and plates are the shared classes and the variables of `lib/look/table.css`, so every theme dresses it too (`docs/table-design.md`, Looks). In its scene it has a `<MascotFloor>` for the mascots' visits, with `data-solid` on its felt or board (a 3D table gives it `ceiling={dock}` instead): `.claude/rules/mascots.md`.
- **`guide.ts`**: `export default` its how to play.
- **`offline.ts`**, only if its engine is in TypeScript: `export default` an `OfflineGame` (`lib/local/game/tables.ts`). Without it, its Python runs in the browser (`.claude/rules/offline.md`).
- **`sample.ts`**: what a new table is by default, for the tests of every game.
- **`music.ts`**: `export default` a `GameMusic`: its songs, three at least, each with a name, its style of music and its `file` in `static/audio/<id>/`, and the playlist (a style) that plays in the game. Their scores go in `frontend/scripts/music/scores/<id>.ts` and `pnpm music <id>` records them (`.claude/rules/music.md`). It can come later: without it, the music that was playing goes on.
- **`cheers.ts`**, only if its rules say what each play is worth: `export default` its `GameCheers`, which scores a move from 0 to 3 for the words over the table, and hand it to `TableShell` in its page. `.claude/rules/cheers.md` says how rare each level has to be and how to measure it.
- **`mvp.ts`**: who the best player of a finished game is, for the victory scene before its results: `export default` a `GameMvp` (`lib/victory/mvp.ts`). Without it there is no scene.
- **`times.ts`**: how long each thing that happens is shown, in ms, with its words for `/dev` (`GameTimes`, `lib/times.svelte.ts`). Its session reads them with `timesOf(id, TIMES)` as it makes each beat, never from a constant, so `/dev` can change them.
- **`summary.ts`**: what the end says, for the kit's `Summary`: who won, the score and a few tiles. A card game's **`flights.ts`** says which cards fly on a move.
- **`achievements.ts`**, if it has achievements, with its drawings in `medals.ts`. In the app for phones they are the only thing of a game that pays matchsticks (`.claude/rules/achievements.md`).

And its pages: `frontend/src/routes/<id>/` (`+page.svelte`, `local`, `learn`, `learn/[level]`, `rules`). The first is a `GameHome`: Create room, Local match, Aprender, Rulebook and Settings, the same for every game. A game so simple that its how to play says it all has no lessons: `lessons: false` in its entry, and no course or `learn` pages.

The home is `Home.svelte` for a game at truco's standard (`next-games-ux.md`): its box on the bar's table in the classic look, and `GameHome` in the others.

Every table game also has the training mode, for its lessons and not for the setup screen: `assisted` in the create body, and a `hint` in the view, which is the move its best bot would make.

`TableGameId` comes from the API's types, so run `make gen-api` once the backend's entry is there. The generated types aren't in git.

### Docs

- `docs/rulebook-<name>.md`: the rules it implements, in English.
- `docs/api/<id>.md`: its routes.
- `.claude/rules/<id>.md`: what whoever changes it has to know.
- A dated file in `docs/ui-decisions/` for its design decisions, and in `docs/adr/` only for an architectural one.

## A one-player game

It lives in the browser only (ADR 0013): the frontend's `entry.ts` (with `group: "solitaires"`), `messages.ts`, `label.ts`, `guide.ts` and `music.ts`, its pages at `/<id>` and `/<id>/play`, its rulebook and its `.claude/rules/<id>.md`. It gives `GameHome` its own `play` snippet, and saves the game in the browser with `lib/solo/`.

## Check it

`make gen-api lint test`. A missing file fails a test that names it (`tests/test_catalogue.py`, `lib/games.test.ts`).

If you find yourself adding your game's name to a file that isn't one of these, look for how the other games avoid it first. What only one game needs can be a field of its entry.
