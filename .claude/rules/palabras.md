---
paths:
  - "backend/app/palabras/**"
  - "backend/app/games/palabras/**"
  - "backend/app/routers/palabras.py"
  - "backend/tests/palabras/**"
  - "backend/tests/test_palabras_api.py"
  - "docs/api/palabras.md"
  - "frontend/src/lib/palabras/**"
  - "frontend/src/routes/palabras/**"
  - "docs/reglamento-palabras.md"
  - "tools/words/**"
---

# Letrero (palabras)

A crossword board game. It is `palabras` in the code, and its name on screen is `NAME` in `lib/palabras/types.ts`.
Rules: `docs/reglamento-palabras.md` (P1-P7).

- 2 to 4 players, in Spanish or English (`lengua`, whatever the app's language is); `assisted`. Offline too. No browser bots, lab or Modo Fiesta.
- **The board, the tile counts, the values and the bonus are our own,** never those of the trademarked game, whose name isn't in the app either.

## The dictionaries

- `app/palabras/words/` is built from free word lists by `uv run tools/words/build.py` (`--check`, `--dump es`). Licences and why: ADR 0015.
- To add or remove a word, change `tools/words/*.txt` and build again.

## Code

- `app/palabras/moves.py` finds every legal play. The bots differ by the words they know and the points they aim for.
- `lib/palabras/board.ts` counts a play before it is sent. It is kept equal to the engine by `tiles.json` and `tests/palabras/test_shared.py`.
- `tray.svelte.ts` has the tiles being placed and the rack's order.
