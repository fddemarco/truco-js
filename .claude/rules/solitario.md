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
- Every face-up card shows its art with its suit's mark (`SuitMark.svelte`) in the top right corner. On a small card the uncovered ones have a bigger number too; a covered one has no band over its art.
