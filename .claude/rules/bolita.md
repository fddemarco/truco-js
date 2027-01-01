---
paths:
  - "frontend/src/lib/bolita/**"
  - "frontend/src/routes/bolita/**"
  - "docs/reglamento-bolita.md"
---

# ¿Dónde está la bolita?

Follow the cup: one player, all in the browser (ADR 0013), in `frontend/src/lib/bolita/`, on a 3D table (`stage.md`).
Rules: `docs/reglamento-bolita.md` (B1-B7).

- 3 to 7 cups, speed, length and two at once are options that change the difficulty. Three misses end a game. It has no lessons.
- **The whole round is settled before anything moves:** `roundOf` gives every step of the shuffle from the seed, and `answerOf` follows it.
- `motion.ts` has the cups' paths and what they promise: never half a place in a frame. The two tables use it.
- Its options are in the table's menu. Its speed is its difficulty: `paced: false` in its entry takes the table's speed out of the settings.
- An answer is saved before its cup goes up.
- `show.ts` (`CupShow`) is what the session asks of `scene.ts` (3D) or `FlatCups.svelte`.

## Modo Fiesta (B7, `party.ts`)

- Surprises that `roundOf` puts between two swaps, from a deck kept in the game. They never touch a cup with a ball, so watching is always enough to win.
- A new one is an id in `SURPRISES`, its place in `scheduled`, its `Moment`, and its drawing in both tables.
