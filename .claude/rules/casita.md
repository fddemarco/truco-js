---
paths:
  - "backend/app/casita/**"
  - "backend/app/games/casita/**"
  - "backend/app/routers/casita.py"
  - "backend/tests/casita/**"
  - "backend/tests/test_casita_api.py"
  - "docs/api/casita.md"
  - "frontend/src/lib/casita/**"
  - "frontend/src/routes/casita/**"
  - "docs/reglamento-casita-robada.md"
---

# Casita robada

Rules: `docs/reglamento-casita-robada.md` (R1-R7). There is no official reglamento: it writes down the common rules, cites its sources and marks what the app adds.

- 2 to 4 players, each alone. Options: `target` (1, 2 or 3 manos) and `assisted`. Offline too. No browser bots, lab or Modo Fiesta.

## Backend

- `app/casita/game.py`: a card does one thing a turn: levantar, robar, agregar or, when nothing else can be done, tirar.
- `bots.py`: dificil plays out `DEALS` deals of the cards it hasn't seen, so the hint is worked out once per turn.
- The wait before a deal counts the moves the table still has to show (`SHOW_MS`).

## Frontend

- A card that does one thing is played with one tap. One that could do more lights up the places it can go, and the next tap chooses.
- A card on the table keeps its place until someone takes it (`arrange` in `types.ts`).
- `flights.ts` measures where the cards fly from and to by their `data-place`.
- `rules.ts` works out the lessons' answers.
