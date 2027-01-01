---
paths:
  - "backend/app/generala/**"
  - "backend/app/games/generala/**"
  - "backend/app/routers/generala.py"
  - "backend/tests/generala/**"
  - "backend/tests/test_generala_api.py"
  - "docs/api/generala.md"
  - "frontend/src/lib/generala/**"
  - "frontend/src/routes/generala/**"
  - "docs/reglamento-generala.md"
  - "tools/generala/**"
  - "frontend/scripts/bake-throws.mjs"
---

# Generala

Rules: `docs/reglamento-generala.md` (G1-G7). There is no official reglamento: it writes down the common rules and cites its sources.

- 2 to 6 players, five dice in 3D (`stage.md`). Options: `doble` and `assisted`. Offline too. No browser bots, lab or Modo Fiesta.

## Backend

- The engine rolls. A roll's event carries a `seed`, drawn apart from the dice, that only picks which recorded throw is shown (ADR 0017).
- `strategy.py` finds the best move of a turn, from the odds (`odds.py`) and what is left to win (`averages.py`).
- `averages.py` is generated. After changing what a box is worth: `cd backend && uv run python ../tools/generala/averages.py` (`--check` only compares).

## Frontend

- `show.ts` (`DiceShow`) is what the table asks of `scene.ts` (3D) or `FlatDice.svelte`.
- Tap a die to keep it. A box is chosen first and then written. Keys 1 to 5, space, the arrows (a box) and Enter.
- `summary.ts` and `achievements.ts` read everything from the sheets.
- `rules.ts` is checked against the engine with `made.json`.
