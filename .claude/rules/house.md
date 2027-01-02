---
paths:
  - "backend/app/house/**"
  - "backend/app/games/house/**"
  - "backend/app/routers/house.py"
  - "backend/tests/house/**"
  - "backend/tests/test_house_api.py"
  - "docs/api/house.md"
  - "frontend/src/lib/house/**"
  - "frontend/src/routes/house/**"
  - "docs/rulebook-steal-the-house.md"
---

# Steal the house

Rules: `docs/rulebook-steal-the-house.md` (R1-R7). There is no official rulebook: it writes down the common rules, cites its sources and marks what the app adds.

- 2 to 4 players, each alone. Options: `target` (1, 2 or 3 hands) and `assisted`. Offline too. No browser bots or lab.

## Backend

- `app/house/game.py`: a card does one thing a turn: take, steal, add or, when nothing else can be done, discard.
- `bots.py`: hard plays out `DEALS` deals of the cards it hasn't seen, so the hint is worked out once per turn.
- The wait before a deal counts the moves the table still has to show (`SHOW_MS`).

## Frontend

- A card that does one thing is played with one tap. One that could do more lights up the places it can go, and the next tap chooses.
- A card on the table keeps its place until someone takes it (`arrange` in `types.ts`).
- `flights.ts` measures where the cards fly from and to by their `data-place`.
- `rules.ts` works out the lessons' answers.
