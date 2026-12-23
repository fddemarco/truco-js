---
paths:
  - "frontend/src/lib/mahjong/**"
  - "frontend/src/routes/mahjong/**"
  - "docs/reglamento-mahjong-solitario.md"
  - "frontend/scripts/mahjong-tiles.mjs"
  - "tools/art/mahjong_glyphs.py"
---

# Mahjong solitaire

- **Mahjong solitaire** (one player, all in the browser, no backend: ADR 0013): rules in `docs/reglamento-mahjong-solitario.md` (M1-M6), everything in `frontend/src/lib/mahjong/`: tiles.ts (the set, what matches), layouts.ts (five layouts drawn as text: tortuga, cancha, mate, sol, obelisco), board.ts (free tiles), deal.ts (deals built backwards, so every one can be won), hint.ts (the pair that wins most random playouts), game.ts (a game is its seed and moves;
  raise `DEAL_VERSION` when a seed stops giving the same deal), session.svelte.ts, Board / MahjongTable / MahjongHome / LayoutPicker, course.ts, rules/.
  Played at `/mahjong/play`; kept on the device with `lib/solo/save.ts`.
  The tiles are drawn by `pnpm gen-mahjong` (`frontend/scripts/mahjong-tiles.mjs`) into `static/mahjong/`.

## Frontend

- `frontend/src/lib/mahjong/`: mahjong solitaire, all of it (rules cited as (M2.1)): tiles.ts, layouts.ts (each layer drawn as text, `##` a tile, half-tile offsets), board.ts (Shape: what blocks each tile;
  `present` a Uint8Array; isFree, freePairs), deal.ts (backwards from the empty layout: always winnable;
  the shuffle is the same over the tiles left), hint.ts (random playouts from each free pair, 900 at most), game.ts (Game: seed, moves, shuffles;
  `boardOf` replays it; records; parse), store.ts (what is kept), session.svelte.ts (MahjongSession: taps, undo, hint, shuffle, the clock), Board.svelte (the tiles as buttons, CSS only: every size a multiple of `--u`, half a tile's width, from the box around it;
  layers step up and left), MahjongTable.svelte (the screen: stats, felt, five buttons;
  at the sides on a phone lying down), LayoutPicker.svelte, MahjongHome.svelte, course.ts (lessons with small boards as figures).
  Images in static/mahjong/ from `pnpm gen-mahjong`
