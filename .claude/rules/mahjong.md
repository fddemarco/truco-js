---
paths:
  - "frontend/src/lib/mahjong/**"
  - "frontend/src/routes/mahjong/**"
  - "docs/reglamento-mahjong-solitario.md"
  - "frontend/scripts/mahjong-tiles.mjs"
  - "tools/art/mahjong_glyphs.py"
---

# Mahjong solitaire

One player, all in the browser (ADR 0013), in `frontend/src/lib/mahjong/`.
Rules: `docs/reglamento-mahjong-solitario.md` (M1-M6).

- **Every deal can be won:** `deal.ts` deals backwards from the empty layout. The shuffle does the same with the tiles left.
- A game is its seed and its moves (`game.ts`). Raise `DEAL_VERSION` when a seed stops giving the same deal.
- `layouts.ts` draws the layouts as text, `##` a tile, with half-tile offsets.
- `hint.ts` gives the pair that wins most random playouts.
- The board is buttons and CSS, with every size a multiple of `--u`, half a tile's width.
- The tiles are drawn by `cd frontend && pnpm gen-mahjong` into `static/mahjong/`. The characters' outlines come from `tools/art/mahjong_glyphs.py`.
