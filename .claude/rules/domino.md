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

- **Dominó:** rules in `docs/reglamento-domino.md` (D1-D8; there is no official reglamento, so it follows the rules in Ruibal's box and, for parejas, Pagat's Latin dominoes, citing both), engine in `backend/app/domino/` (tiles.py: the 28 tiles;
  game.py: Hand (the salida, the line, drawing, passing, dominó and cierre), Partida;
  bots.py: server bots facil / normal / dificil), at the table in `backend/app/games/domino/` (DominoSession, its schemas) with `POST /api/domino` and `POST /api/domino/{id}/play` (jugar, robar;
  the table passes for whoever can't move). UI in `frontend/src/lib/domino/` (DominoSession, DominoTable, Line and its layout, HandPanel), its home at `/domino`, what its setup offers in `lib/domino/setup.ts`, lessons at `/domino/learn` (`lib/domino/course.ts`), rules at `/domino/rules` (es/en).
  Formats mano a mano, tres, cuatro (with pozo) and parejas (without);
  target 100 or 50; `assisted` (hints, and the numbers each player lacks);
  offline like truco. The tiles are drawn in the page (`DominoTile.svelte`), no art.
  No browser bots, lab or Modo Fiesta yet.

## Backend

- `backend/app/games/domino/`: dominó at the table (imports no truco): session.py (DominoSession(TableGame): app.domino's Partida played by the seats, server bots by level, the table's own pass for whoever can't move, `lacks` from what each seat drew or passed on, the last hand kept as `last_hand`;
  the wait before a deal counts the moves the table still has to show, SHOW_MS, equal to the frontend's beats), schemas.py (DominoCreate, DominoPlay, DominoView extends TableView[DominoSeatView], DominoEventView (an event with its tile and side), DominoHandResultView).
  Routes in routers/domino.py
- `backend/app/domino/`: dominó's rules (no web or DB imports; docs/reglamento-domino.md, cited as (D5.2)): tiles.py (Tile, the 28), game.py (DominoFormat, Config: format, target;
  Hand: deal, salida, legal moves at each end, forced draws down to the pozo's reserve, passes, dominó and cierre with their points;
  Partida: hands to the target), bots.py (DominoLevel facil / normal / dificil, `choose`)

## Frontend

- `frontend/src/lib/domino/`: dominó: session.svelte.ts (DominoSession extends TableSession: `play(tile, side)`, `draw()`, a beat per step, others think THINK_MS;
  its times are the backend's SHOW_MS), DominoTable.svelte (other players on top with their tiles face down, the line on the felt, the hand at the bottom with the pozo beside the prompt: a tile that goes at one end is played with one tap, one that goes at both shows its two places on the line), Line.svelte + layout.ts (where each tile lies: from the salida outwards, turning down at the right edge and up at the left, so a tile never moves once it is down;
  `reachFor` the felt's shape, `unitFor` its size), DominoTile.svelte + pips.ts (a tile in HTML, no images), HandPanel.svelte (between hands: what everyone was left with, the points;
  the winner at the end), DominoPage.svelte, text.ts, types.ts, rules/es.md + en.md, rules.ts + course.ts (the lessons: Unir fichas, Dominó o cierre, Jugar con cabeza;
  rules.ts works out the answers), Figure.svelte (a lesson's tiles).
  Assisted mode marks the view's `hint` and says under each player the numbers they lack.
  routes/domino is its home (GameHome), setup.ts what its setup offers (format, target, hints), domino/learn its lessons.
  No browser bots or lab yet
