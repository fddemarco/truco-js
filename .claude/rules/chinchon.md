---
paths:
  - "backend/app/chinchon/**"
  - "backend/app/games/chinchon/**"
  - "backend/app/routers/chinchon.py"
  - "backend/tests/chinchon/**"
  - "backend/tests/test_chinchon_api.py"
  - "docs/api/chinchon.md"
  - "frontend/src/lib/chinchon/**"
  - "experiments/golden_chinchon_tables.py"
  - "frontend/src/routes/chinchon/**"
  - "docs/rulebook-chinchon.md"
---

# Chinchón

Rules: `docs/rulebook-chinchon.md` (C1-C9), from the Juegos Bonaerenses' Chin-Chón rulebook, cited by its articles. The options are marked there.

- 2 to 4 players. Options: deck (50 with two jokers, 48 or 40), limit 100 or 101, minus ten, rejoin, `assisted`. Offline too.
- It has browser bots and a lab (`card-game-bots.md`).
- **Conga is built on the Python engine and its table** (`conga.md`), and plays on them on this device too: a change there must pass conga's tests.

**There are two engines, and they have to be equal:** the TypeScript one, which plays chinchón on this device, and the Python one, frozen, for online play and for conga (`docs/adr/2027-01-02-trucos-table-is-in-typescript.md`).
A rule changes in both: Python first, `make golden`, and then the TypeScript until `sim.test.ts` and `golden.test.ts` replay everything. `offline.md` says how to see what differs.

## The TypeScript engine

- `lib/chinchon/sim/` has the rules, for the table, the bots and the lab: `melds.ts` is `melds.py`, down to its ties, which are broken by the suits' names in English. The table's levels are in `bots/bots.ts` (`LEVELS`).
- `lib/chinchon/engine/` is the table: what happened, what each seat did, the hints and the views.

## Backend

- `app/chinchon/melds.py`: `arrange` puts a hand in the melds that leave the fewest points, and `lay_down` lays everyone's at a cut, with the lay-offs. The app does it, not the players.
- What others can't see: the draws from the stock, and the card put face down to cut.
- A joker is a card with the suit `joker`.
- `player_stats` (the whole match) are kept by the session, not by the engine: older saves have none. Conga has them too, but no achievements.

## Frontend

- `ChinchonTable.svelte`, on the kit's `CardTable`: tap the stock or the pile to draw; pick a card, then Discard (or let it go over the felt), or Cut, which says what the cut is worth and takes two taps. ✂ marks the cards that can cut.
- `HandResult.svelte` is how everyone laid down, between hands and in the end's second tab.
- `rules.ts` is a small port of `melds.py`, for the lessons.
- `variants.ts` has what the table says for chinchón and for conga (`variantOf(view)`).
