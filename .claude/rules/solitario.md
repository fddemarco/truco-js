---
paths:
  - "frontend/src/lib/solitario/**"
  - "frontend/src/routes/solitario/**"
  - "docs/reglamento-solitario.md"
---

# Solitario

- **Solitario** (`/solitario`, one player, ADR 0013): the seven-column solitaire (Klondike) with the truco cards.
  Rules in `docs/reglamento-solitario.md` (S1-S7; the columns go down with another suit each time, since the Spanish suits don't come in two colours), all in `frontend/src/lib/solitario/`: `game.ts` (the engine: a deal from a seed, moves as plain values, states never changed), `solver.ts` (best-first search: only winnable deals are dealt, the hint is the next move of a way that wins, and when nothing useful is left), `session.svelte.ts` (undo, time, hint, the finish that plays itself), `records.ts` (what the device keeps), `layout.ts` + `SolitarioTable.svelte` (every card one element that slides to its place;
  tap to move, drag to choose). Options: one or three cards per turn of the mazo, 40 or 48 cards.
  Lessons in `course.ts`, rules es/en in `rules/`. No backend.

## Frontend

- `frontend/src/routes/solitario/`: the solitaire's home, play (the table), learn, rules
- `frontend/src/lib/solitario/`: the solitaire with the Spanish deck, one player, no server (ADR 0013): game.ts (the engine, pure: deal(options, seed), apply(state, move) or null, targetsOf, tapTarget (a tap's place), canAdvance, finishing), solver.ts (solve: won with the moves, lost, or unknown at its limit;
  isStuck), session.svelte.ts (SolitarioSession: play, tap, tapColumn, undo, askHint (keeps the way it found while it is followed), playFinish;
  newGame, winnableSeed), records.ts (the game as its seed and moves, replayed and checked when read back;
  options; records per deck and draw), layout.ts (every card's place from the felt's room), SolitarioTable.svelte (the table: cards keyed by id and moved with a transform, so moves, undos and deals animate by themselves;
  pointer dragging; the covered cards' number and suit in the strip that stays in sight;
  keys: space, P, 1-7, Z, H, N), NewGame.svelte (the options sheet), WonPanel.svelte, SolitarioHome.svelte, text.ts, course.ts, rules/es.md + en.md
