---
paths:
  - "backend/app/checkers/**"
  - "backend/app/games/checkers/**"
  - "backend/app/routers/checkers.py"
  - "backend/tests/checkers/**"
  - "backend/tests/test_checkers_api.py"
  - "docs/api/checkers.md"
  - "docs/rulebook-checkers.md"
  - "frontend/src/lib/checkers/**"
  - "frontend/src/routes/checkers/**"
---

# Checkers

- **Checkers** (`/checkers`, 2 players) follows the checkers played in Argentina, on 8 by 8 with twelve pieces each: rules in `docs/rulebook-checkers.md` (D1-D7), which says where each comes from (the Ruibal box, the Juegos Bonaerenses).
- It is neither American checkers (there the king moves one cell) nor international draughts (there a man takes backward).
- Options: `capture` (`mandatory`, `huff`) and `assisted`.
- Offline like truco, and two people on one device too. No browser bots or lab.

## Backend

- `backend/app/checkers/board.py`: a board is a tuple of 64 numbers, and `lawful` gives the whole moves (`Move`: `path`, `taken`), each chain to its end.
- `backend/app/checkers/game.py`: `Match` (`play`, `huff`, the ways it ends).
- `backend/app/checkers/bots.py`: easy, normal and hard share one search. `NODES` limits hard by positions looked at, not by time, so a hint is the same everywhere; it also runs in the browser, which is slower.
- `backend/app/games/checkers/`: the table. A view has `moves` only for the seat whose turn it is, and the UI never works out a move.

## Frontend

- `Board.svelte` draws the board, its marks and its pieces, with taps, dragging and keys, and knows no rules; `Figure.svelte` is the same board, still, for the lessons and the examples.
- `moves.ts` builds a move from taps out of the view's `moves`: a chain that forks goes jump by jump, and the piece stands where it has got to before the move is sent.
- `rules.ts` is the rules again, only for the lessons. It and the engine are tested on the same `positions.json` (`course.test.ts`, `tests/checkers/test_shared.py`): add a position there when a rule changes.
- `session.svelte.ts`: a beat lasts as long as the piece's jumps. There are no secrets, so a shared device changes hands with no curtain.
- With `huff`, nothing on screen says you can take: noticing it is the game.
