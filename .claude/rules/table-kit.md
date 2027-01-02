---
paths:
  - "frontend/src/lib/table/**"
---

# The table kit every game shares

`frontend/src/lib/table/` is written against `TableView`, the fields every view has, and imports no game (`table.test.ts` checks).

- **`TableSession`** (`session.svelte.ts`) keeps the tokens, polls, plays the beats and handles people leaving.
  A game overrides `beatsFor`, `land`, `refreshed` and `arrived`. It asks one thing at a time: 2 s after the last answer (`pollMs`), right at `deal_at`, and never while the page is hidden.
- A room and its game are two kinds of view at one address: `onTurned` hands the page over, and `again` goes back to the room.
- **`TableShell`** draws what isn't the game: errors, the ping, the lobby, the wait for who left, giving up, the screen after an early end, the seat switcher and the curtain between two people on one device (none between `mates`, the seats that one person plays at once). The game's table is its snippet.
  It also calls what every finished game does: the MVP's scene and the achievements, which pay the matchsticks.
- **`TableMenu`** is the ☰ of every table but truco's, which has its own. `more` are the rows that only one game has.
- **`CardTable`** is the table of a card game with a felt and a hand: its rows depend only on the screen, and the game fills them with snippets (`docs/adr/2027-01-01-a-card-table-of-the-kit.md`). `CardHand` is the hand, `ScorePlate` a side's score.
  Cards fly between the places that the page names with `data-spot`: the game's `flights.ts` turns a beat into `Flights`.
- **`Summary`** is the end of every game but truco, filled by the game's `summary.ts`, on the `EndScreen` that truco's `GameOver` uses too.
- **`tableKeys`** (`keys.svelte.ts`) is a table's `keydown`, and `<Key>` writes a key on its button. Tab hides them.
- **`createTable`** (`create.ts`) makes a game whose people are all on this device: in the browser, or on the server where that can't run.
- **`SeatBots`** plays the browser bots of the card games (`card-game-bots.md`). Truco's go through `$lib/bots/host`.
- **`storage.ts`** keeps this browser's games: tokens and hosted bots. They are pruned after a week. It knows which ones are being played (`TableShell` says so), and `left.ts` gives a home the way back to the last one on this device.
- A table that sends a player away says why once, on the hub (`notice.ts`).
