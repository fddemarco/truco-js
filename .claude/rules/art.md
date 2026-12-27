---
paths:
  - "assets/**"
  - "tools/art/**"
  - "docs/art-prompts.md"
  - "frontend/scripts/{import-art,generate-cards}.mjs"
---

# Art

- **Art** (cards, and the first painting of an avatar) is made with an image model from `docs/art-prompts.md`.
  The comodines are painted figures put on the deck's own SVG card (paper, frame, corner stars) by `tools/art/comodines.py`.
  The English deck (52 cards, two jokers, a back; for canasta and poker) is drawn whole by `tools/art/english_deck.py`: `$lib/englishCards.ts`, `EnglishCard.svelte`, §2.7 there.
  The avatars are SVG drawings made by scripts, señas and portraits too (§1.5 there): the bodies are `assets/bases/<id>.svg`, the faces `tools/art/cast/<id>.py` over the shared `kit.py`, drawn by `tools/art/draw_cast.py`; Tiburón, the reference for the cast, is whole in `tools/art/tiburon.py`.
  Change those, never the SVGs in `assets/avatars/`.
  The story mode's cast (relatives of the ten, the pupils' outfits, Roca as champion) reuse those faces and are dressed by `cast/wardrobe.py`, `cast/outfits.py` and `cast/mundial.py` (the current cast's Mundial outfits) and `cast/skins.py` (looks kept for later, given by nothing yet), with no file in `assets/bases/`; those in the story are in `STORY_CAST` (`lib/avatar/storyCast.ts`), and not in `CHARACTERS`.
  A resting face is calm: relaxed brows and a closed mouth with a half-smile, the same in the whole cast but for Tiburón and Calculadora, whose own is longer and steeper (`smug` in the kit).
  Source images live in `assets/` (committed; `assets/work/` is gitignored).
  Painted avatar galleries are cut out and aligned by `tools/art/avatars.py`, a standalone uv script, which also edits señas the model can't draw (mirror, lift brows, patch, Inkscape SVG overlays).
  Final avatars live flat in `assets/avatars/<character>/` (base, portrait, 8 señas) with no dependencies between them;
  work files go to `assets/work/`. `pnpm import-art` writes the committed WebPs to `frontend/static/`.
  The workflow and the review bar for señas are in `docs/art-prompts.md`.
