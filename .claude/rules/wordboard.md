---
paths:
  - "backend/app/wordboard/**"
  - "backend/app/games/wordboard/**"
  - "backend/app/routers/wordboard.py"
  - "backend/tests/wordboard/**"
  - "backend/tests/test_wordboard_api.py"
  - "docs/api/wordboard.md"
  - "frontend/src/lib/wordboard/**"
  - "frontend/src/routes/wordboard/**"
  - "docs/rulebook-wordboard.md"
  - "tools/words/**"
---

# Wordboard (wordboard)

A crossword board game. It is `wordboard` in the code, and its name on screen is `NAME` in `lib/wordboard/types.ts`.
Rules: `docs/rulebook-wordboard.md` (P1-P7).

- 2 to 4 players, in Spanish or English (`language`, whatever the app's language is); `assisted`. Offline too. No browser bots or lab.
- **The board, the tile counts, the values and the bonus are our own,** never those of the trademarked game, whose name isn't in the app either.

## The dictionaries

- `app/wordboard/words/` is built from free word lists by `uv run tools/words/build.py` (`--check`, `--dump es`). Licences and why: ADR 0015.
- To add or remove a word, change `tools/words/*.txt` and build again.

## Code

- `app/wordboard/moves.py` finds every legal play. The bots differ by the words they know and the points they aim for.
- `lib/wordboard/board.ts` counts a play before it is sent. It is kept equal to the engine by `tiles.json` and `tests/wordboard/test_shared.py`.
- `tray.svelte.ts` has the tiles being placed and the rack's order.
