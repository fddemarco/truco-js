---
paths:
  - "frontend/src/lib/solitario/**"
  - "frontend/src/routes/solitario/**"
  - "docs/reglamento-solitario.md"
---

# Solitario

The seven-column solitaire (Klondike) with the Spanish deck, 48 cards from 1 to 12: one player, all in the browser (ADR 0013), in `frontend/src/lib/solitario/`.
Rules: `docs/reglamento-solitario.md` (S1-S7). The columns go down with another suit each time, since the Spanish suits don't come in two colours.

- Options: one or three cards per turn of the mazo.
- `game.ts`: a state is never changed, `apply(state, move)` gives another one or null.
- `solver.ts`: only deals that can be won are dealt, and the hint is the next move of a way that wins.
- A game is kept as its seed and its moves, replayed and checked when it is read back (`records.ts`).
- Every card is one element that slides to its place (`layout.ts`), so moves, undos and deals animate by themselves.
- The cards are the plain ones, with nothing drawn over them. On a phone held upright the columns lie on their side, in seven rows that grow to the right.
- A lesson (`lessons.ts`) is a real deal played on `SolitarioTable`, and `coach.ts` says what to do from the position. No help text says where things are on the screen: the table has more than one layout, and a test checks it.
