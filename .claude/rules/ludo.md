---
paths:
  - "backend/app/ludo/**"
  - "backend/app/games/ludo/**"
  - "backend/app/routers/ludo.py"
  - "backend/tests/ludo/**"
  - "backend/tests/test_ludo_api.py"
  - "docs/api/ludo.md"
  - "docs/reglamento-ludo.md"
  - "frontend/src/lib/ludo/**"
  - "frontend/src/routes/ludo/**"
  - "frontend/static/ludo/**"
---

# Ludo

- **Ludo** (`/ludo`, 2 to 4 players, a board and one die): rules in `docs/reglamento-ludo.md` (L1-L7).
  There is no official reglamento, so it writes down the common rules and cites its sources.
- Options: `fichas` (4 or 2), `barreras`, `premio`, `assisted`.
- Offline like truco.
  No browser bots, lab or Modo Fiesta.
- **A token is a number, its step** (`board.py`, `rules.ts`): 0 in its casa, 1 on its salida, up to 51 on the track, 52 to 56 on its recta final, 57 on the meta.
  Steps are counted from each player's own salida, so comparing two players' tokens needs `square(arm, step)`.
- **A seat's `arm` is its place on the board and its colour** (0 to 3, clockwise).
  Two players sit opposite each other, on arms 0 and 2: never use the seat number for either.

## Backend

- `backend/app/ludo/`: the rules (no web or DB imports), cited as (L4.1): board.py (steps, squares, safe ones), game.py (Config, Partida: `tirar`, `mover`, eating, barreras, the three sixes, the ranking), bots.py (LudoLevel facil / normal / dificil; the weights are constants at the top).
- The table makes a move that leaves nothing to choose and passes when there is none, in the same request: the client only sends `mover` when there is a choice.
- `backend/app/games/ludo/`: at the table: session.py (no deals to wait for: a step per roll and per move; each roll's event carries a `seed` for the 3D throw, drawn apart from the die), schemas.py, entry.py.
  Routes in routers/ludo.py.
- `backend/tests/ludo/test_shared.py` writes `frontend/src/lib/ludo/cases.json`, positions of real partidas that `rules.ts` has to answer like the engine.
  After changing a rule: `cd backend && uv run python -m tests.ludo.test_shared`.

## Frontend

- `rules.ts`: the rule helpers of the lessons, the examples and the test above (`square`, `isSafe`, `landing`, `eaten`).
- `board.ts`: the geometry, the same for both boards: where each step is (`spotOf`), the way between two (`wayOf`), tokens making room for each other (`placed`), what a tap means (`offerAt`), the printed shapes (`print`) and turning it all for the player's arm (`turned`).
- `show.ts`: `LudoShow`, what the table asks of whatever draws the board, and how long everything takes.
  scene.ts draws it in 3D (only through `await import`), FlatBoard.svelte flat, without WebGL and in the tests; Board.svelte is the flat drawing, which the lessons and examples use too (Figure.svelte).
- The die and its recorded throws are the stage's (`$lib/stage/dice/`, stage.md).
- `session.svelte.ts`: LudoSession extends TableSession (`roll()`, `advance(token)`).
  `stepBeat` gives each step the time its animation takes.
  Nothing is hidden, so a shared device changes hands at once (`settle`), before the next seat's own view is asked for.
- `LudoTable.svelte`: `seen` is the table as far as it has been shown; the words and the players' dots wait for it, so nothing is told before the die lies still.
  Tap a token or its ring to move it; keys 1 to 4 for the tokens, space rolls.
- Don't import anything called `target` into a `.svelte` file: Vite's server-side transform breaks Svelte's `new.target`.
- `frontend/static/ludo/tablero.svg` is its picture at the homes, drawn from `board.ts`' shapes.
- Why it looks and plays like this: `docs/ui-decisions/2026-12-23-ludo-table.md`.
