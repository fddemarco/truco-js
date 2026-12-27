---
paths:
  - "backend/app/canasta/**"
  - "backend/app/games/canasta/**"
  - "backend/app/routers/canasta.py"
  - "backend/tests/canasta/**"
  - "backend/tests/test_canasta_api.py"
  - "docs/api/canasta.md"
  - "frontend/src/lib/canasta/**"
  - "frontend/src/routes/canasta/**"
  - "docs/reglamento-canasta.md"
---

# Canasta

Rules: `docs/reglamento-canasta.md` (T1-T11). There is no official Argentine reglamento: it is classic canasta as Pagat describes it, citing each source.

- Formats parejas, mano a mano and tres; target 5000, 3000 or 1500; `assisted`. Offline too. No browser bots, lab or Modo Fiesta.
- 108 cards: two English decks (`app/cards/english.py`, `$lib/englishCards.ts`) and four jokers.

## Backend

- `app/canasta/melds.py`: `opening` is the cheapest juegos worth the minimum, and `way_out` the best way to put a whole hand down.
- `app/canasta/game.py`: phases robar, jugar and responder (asking the partner), the pozo and when it is frozen, the red threes.
- The view gives the ways to take the pozo (`takes`) and to cut (`way_out`), so no client works them out.
- The wait before a deal counts the moves the table still has to show: `SHOW_MS` and `SHOW_END_MS` are the frontend's beats, so change them together.
- `bots.py`: dificil deals the hidden cards `WORLDS` times and plays each choice out.

## Frontend

- `plan.svelte.ts`: the cards picked, by key since every card is there twice, and the juegos set aside until they are worth the opening.
- The felt turns from one over the other to side by side by a container query. The four buttons never move.
- `rules.ts` reads the juegos a selection makes, for the table and for the lessons.
