---
paths:
  - "assets/**"
  - "tools/art/**"
  - "docs/art-prompts.md"
  - "frontend/scripts/{import-art,generate-cards}.mjs"
---

# Art

- **Art** (avatars, señas, cards) is made with an image model from `docs/art-prompts.md`.
  The comodines are painted figures put on the deck's own SVG card (paper, frame, corner stars) by `tools/art/comodines.py`.
  The English deck (52 cards, two jokers, a back; for canasta and poker) is drawn whole by `tools/art/english_deck.py`: `$lib/englishCards.ts`, `EnglishCard.svelte`, §2.7 there.
  Señas can also be drawn as SVG layers over a painted base for any avatar by `tools/art/senas.py` from a face file in `tools/art/faces/` (Cabulera, Sombra, Cazadora and Voltio are made this way;
  §1.5 there).
  Tiburón is drawn whole in SVG, señas and portrait too, by `tools/art/tiburon.py` (§1.6 there): change the script, never his SVGs.
  Source images live in `assets/` (committed; `assets/work/` is gitignored).
  Avatar galleries are cut out and aligned by `tools/art/avatars.py`, a standalone uv script, which also edits señas the model can't draw (mirror, lift brows, patch, Inkscape SVG overlays).
  Final avatars live flat in `assets/avatars/<character>/` (base, portrait, 8 señas) with no dependencies between them;
  work files go to `assets/work/`. `pnpm import-art` writes the committed WebPs to `frontend/static/`.
  The workflow and the review bar for señas are in `docs/art-prompts.md`.
