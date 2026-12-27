---
paths:
  - "backend/app/conga/**"
  - "backend/app/games/conga/**"
  - "backend/app/routers/conga.py"
  - "backend/tests/conga/**"
  - "backend/tests/test_conga_api.py"
  - "docs/api/conga.md"
  - "frontend/src/lib/conga/**"
  - "frontend/src/routes/conga/**"
  - "docs/reglamento-conga.md"
---

# Conga

Chinchón's sibling, written as what it changes of it (ADR 0018): the one game that imports another.
Rules: `docs/reglamento-conga.md` (K1-K9). There is no official reglamento, so it cites its sources and falls back on chinchón's.

- 2 to 4 players. Options: deck, limit 70, 100 or 150, reenganche, `assisted`. Offline too. No browser bots, lab or Modo Fiesta.
- What changes: the as de oros is the comodín (in the decks of 40 and 48; the one of 50 has two painted ones), and the mano opens with eight cards.
- Nobody may cut in the first round, holding both comodines, or if it would leave them over the limit; and nobody lays cards off after a menos diez.

## Backend

- `app/conga/game.py` subclasses chinchón's Config, Hand and Partida (`no_cut` says why a cut is refused), and `CongaSession` subclasses `ChinchonSession`. The move and the view are chinchón's, and `game` says which it is.
- `bots.py`: dificil is a port of the lab's `heur-tuned-1`.

## Frontend

The table is chinchón's (`lib/chinchon/variants.ts`). Only its setup, lessons and rules are here.
