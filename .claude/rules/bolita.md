---
paths:
  - "frontend/src/lib/bolita/**"
  - "frontend/src/routes/bolita/**"
  - "docs/reglamento-bolita.md"
---

# ¿Dónde está la bolita?

- **¿Dónde está la bolita?** (`/bolita`, follow the cup, one player, in the browser: ADR 0013): rules in `docs/reglamento-bolita.md` (B1-B6), everything in `frontend/src/lib/bolita/`: game.ts (a game is its options, seed and counts;
  `roundOf` gives the whole shuffle before anything moves, `answerOf` follows it;
  the speed is a sigmoid of the balls found, `rateAfter`, and inside a shuffle, `rateWithin`), motion.ts (the cups' paths and the promises about them: never half a place in a frame), session.svelte.ts (the phases;
  it drives a `CupShow`), scene.ts (the 3D table) and FlatCups.svelte (the flat one), NewGame.svelte (3 to 7 cups, speed, length, two at once), course.ts, rules/.
  Options change the difficulty; three misses end a game. Modo Fiesta (B7, party.ts): surprises (more balls, colours, beer, a kick, one more cup, a blackout) that `roundOf` puts between the swaps as a step's `moment`, from a deck kept in the game;
  both tables draw them (the 3D things in models.ts), and `settling` puts the row back after.

## Frontend

- `frontend/src/lib/bolita/`: ¿Dónde está la bolita?, follow the cup, all of it (rules cited as (B2.1)): game.ts (the engine, pure: options, `roundOf` (every step of the shuffle from the seed), `answerOf`, `choose`, the speed's sigmoid, records, parse), motion.ts (where the cups are at each moment, `stepSeconds`;
  the 3D and the flat table both use it), show.ts (CupShow: what the session asks of whatever draws), party.ts (Modo Fiesta, B7: the deck of surprises, `Moment`s between swaps, `Row`, the palette;
  a new surprise is an id in SURPRISES, its place in `scheduled`, its `Moment` and its drawing in both tables), session.svelte.ts (BolitaSession: phases ready / busy / pick / over;
  `picks` when there are several balls, `happened` the surprises shown;
  an answer is saved before its cup goes up and shown after), scene.ts + models.ts (three.js;
  only through `await import`; models.ts is the boot, the beer and its puddle), FlatCups.svelte + frames.ts (without WebGL, and in the tests), BolitaTable.svelte, NewGame.svelte, SpeedCurve.svelte, BolitaHome.svelte, store.ts, course.ts + CupsFigure.svelte, rules/
