---
paths:
  - "backend/app/domino/**"
  - "backend/app/games/domino/**"
  - "backend/app/routers/domino.py"
  - "backend/tests/domino/**"
  - "backend/tests/test_domino_api.py"
  - "docs/api/domino.md"
  - "frontend/src/lib/domino/**"
  - "frontend/src/routes/domino/**"
  - "docs/reglamento-domino.md"
---

# Dominó

Rules: `docs/reglamento-domino.md` (D1-D8). There is no official reglamento: it follows Ruibal's box and, for parejas, Pagat's Latin dominoes.

- Formats mano a mano, tres and cuatro (with a pozo) and parejas (without); target 100 or 50; `assisted`, which also says the numbers each player lacks. Offline too. No browser bots, lab or Modo Fiesta.

## Backend

- `app/domino/game.py`: the salida, the line, drawing down to the pozo's reserve, dominó and cierre.
- The table passes for whoever can't move.
- `lacks` is what each seat showed it doesn't have, by drawing or passing.
- The wait before a deal counts the moves the table still has to show: `SHOW_MS` is the frontend's beats, so change them together.

## Frontend

- `layout.ts` lays the line from the salida outwards, turning at the edges, so **a tile never moves once it is down**.
- A tile that goes at one end is played with one tap. One that goes at both shows its two places.
- The tiles are HTML (`DominoTile.svelte`), with no images.
- `rules.ts` works out the lessons' answers.
