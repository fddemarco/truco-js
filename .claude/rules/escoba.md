---
paths:
  - "backend/app/escoba/**"
  - "backend/app/games/escoba/**"
  - "backend/app/routers/escoba.py"
  - "backend/tests/escoba/**"
  - "backend/tests/test_escoba_api.py"
  - "docs/api/escoba.md"
  - "frontend/src/lib/escoba/**"
  - "experiments/golden_escoba_tables.py"
  - "frontend/src/routes/escoba/**"
  - "docs/rulebook-escoba-15.md"
---

# Escoba de 15

Rules: `docs/rulebook-escoba-15.md` (E1-E9), from the Juegos Bonaerenses' rulebook, cited by its articles.

- Formats `heads_up`, `pairs`, `three` and `four`; target 15, 21 or 30; `assisted`. Offline too.
- It has browser bots and a lab (`card-game-bots.md`).

**There are two engines, and they have to be equal:** the TypeScript one, which plays on this device, and the Python one, frozen, for online play (`docs/adr/2027-01-02-trucos-table-is-in-typescript.md`).
A rule changes in both: Python first, `make golden`, and then the TypeScript until `sim.test.ts` and `golden.test.ts` replay everything. `offline.md` says how to see what differs.

## The TypeScript engine

- `lib/escoba/sim/game.ts` has the rules, for the table, the bots and the lab: unlike truco's sim, this one is complete. The table's levels are in `bots/bots.ts` (`LEVELS`).
- `lib/escoba/engine/` is the table: what happened, what each seat did, the hints and the views.
- The order of the legal moves is part of the engine: the easy bot draws by it.

## Backend

- `app/escoba/game.py`: the muestra, the legal moves, what is left for the last to take, and the count (setenta included).
- The count stays in the view as `last_count` between hands.
- `player_stats` (the whole partida) and, once it ends, `full_hands` are kept by the session, not by the engine: older saves have none.

## Frontend

- `EscobaTable.svelte`, on the kit's `CardTable`: pick a card and tap what it lifts off the felt. The button plays only at 15, and a card with one thing to lift picks it by itself.
- `Count.svelte` is the count, between hands and in the end's second tab.
- `rules.ts` works out the lessons' answers (values, captures, sweeps, setenta).
