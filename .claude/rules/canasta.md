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
  - "docs/rulebook-canasta.md"
---

# Canasta

Rules: `docs/rulebook-canasta.md` (T1-T11). There is no official Argentine rulebook: it is classic canasta as Pagat describes it, citing each source.

- Formats pairs, heads up and three; target 5000, 3000 or 1500; `assisted`. Offline too. No browser bots or lab.
- 108 cards: two English decks (`app/cards/english.py`, `$lib/englishCards.ts`) and four jokers.

## Backend

- `app/canasta/melds.py`: `opening` is the cheapest melds worth the minimum, and `way_out` the best way to put a whole hand down.
- `app/canasta/game.py`: phases draw, play and answer (asking the partner), the pile and when it is frozen, the red threes.
- The view gives the ways to take the pile (`takes`) and to cut (`way_out`), so no client works them out.
- The wait before a deal counts the moves the table still has to show: `SHOW_MS` and `SHOW_END_MS` are the frontend's beats, so change them together.
- `bots.py`: hard deals the hidden cards `WORLDS` times and plays each choice out.

## Frontend

- `plan.svelte.ts`: the cards picked, by key since every card is there twice, and the melds set aside until they are worth the opening.
- The felt turns from one over the other to side by side by a container query. The four buttons never move.
- `rules.ts` reads the melds a selection makes, for the table and for the lessons.
