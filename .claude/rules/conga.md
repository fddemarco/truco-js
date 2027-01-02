---
paths:
  - "backend/app/conga/**"
  - "backend/app/games/conga/**"
  - "backend/app/routers/conga.py"
  - "backend/tests/conga/**"
  - "backend/tests/test_conga_api.py"
  - "docs/api/conga.md"
  - "frontend/src/lib/conga/**"
  - "experiments/golden_conga_tables.py"
  - "frontend/src/routes/conga/**"
  - "docs/rulebook-conga.md"
---

# Conga

Chinchón's sibling, written as what it changes of it (ADR 0018): the one game that imports another.
Rules: `docs/rulebook-conga.md` (K1-K9). There is no official rulebook, so it cites its sources and falls back on chinchón's.

- 2 to 4 players. Options: deck, limit 70, 100 or 150, rejoin, `assisted`. Offline too. No browser bots or lab.
- What changes: the ace of coins is the joker (in the decks of 40 and 48; the one of 50 has two painted ones), and the hand opens with eight cards.
- Nobody may cut in the first round, holding both jokers, or if it would leave them over the limit; and nobody lays cards off after a minus ten.

**There are two engines, and they have to be equal:** the TypeScript one, which plays conga on this device, and the Python one, frozen, for online play (`docs/adr/2027-01-02-trucos-table-is-in-typescript.md`).
A rule changes in both: Python first, `make golden`, and then the TypeScript until `golden.test.ts` replays everything.

## The TypeScript engine

- `lib/conga/engine/` extends chinchón's sim and its table as the Python does: `game.ts` (the hand and the match), `bots.ts` and `session.ts`.
- Its jokers have ids of their own in `lib/chinchon/sim/melds.ts`, because they are worth 25: the ace of coins is one of them.

## Backend

- `app/conga/game.py` subclasses chinchón's Config, Hand and Match (`no_cut` says why a cut is refused), and `CongaSession` subclasses `ChinchonSession`. The move and the view are chinchón's, and `game` says which it is.
- `bots.py`: hard is a port of the lab's `heur-tuned-1`.

## Frontend

The table is chinchón's (`lib/chinchon/variants.ts`). Only its setup, lessons and rules are here.
