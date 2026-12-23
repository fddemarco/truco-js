---
paths:
  - "backend/app/damas/**"
  - "backend/app/games/damas/**"
  - "backend/app/routers/damas.py"
  - "backend/tests/damas/**"
  - "backend/tests/test_damas_api.py"
  - "docs/api/damas.md"
  - "docs/reglamento-damas.md"
  - "frontend/src/lib/damas/**"
  - "frontend/src/routes/damas/**"
---

# Damas

- **Damas** (`/damas`, 2 players) follows the damas played in Argentina, on 8 by 8 with twelve pieces each: rules in `docs/reglamento-damas.md` (D1-D7), which says where each comes from (the Ruibal box, the Juegos Bonaerenses).
- It is neither American checkers (there the king moves one cell) nor international draughts (there a man takes backward).
- Options: `comer` (`obligatorio`, `soplar`) and `assisted`.
- Offline like truco, and two people on one device too. No browser bots, lab or Modo Fiesta.

## Backend

- `backend/app/damas/board.py`: a board is a tuple of 64 numbers, and `lawful` gives the whole moves (`Move`: `path`, `taken`), each chain to its end.
- `backend/app/damas/game.py`: `Partida` (`play`, `soplar`, the ways it ends).
- `backend/app/damas/bots.py`: facil, normal and dificil share one search. `NODES` limits dificil by positions looked at, not by time, so a hint is the same everywhere; it also runs in the browser, which is slower.
- `backend/app/games/damas/`: the table. A view has `moves` only for the seat whose turn it is, and the UI never works out a move.

## Frontend

- `Board.svelte` draws the board, its marks and its pieces, with taps, dragging and keys, and knows no rules; `Figure.svelte` is the same board, still, for the lessons and the examples.
- `moves.ts` builds a move from taps out of the view's `moves`: a chain that forks goes jump by jump, and the piece stands where it has got to before the move is sent.
- `rules.ts` is the rules again, only for the lessons. It and the engine are tested on the same `positions.json` (`course.test.ts`, `tests/damas/test_shared.py`): add a position there when a rule changes.
- `session.svelte.ts`: a beat lasts as long as the piece's jumps. There are no secrets, so a shared device changes hands with no curtain.
- With `soplar`, nothing on screen says you can take: noticing it is the game.
