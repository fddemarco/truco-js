---
paths:
  - "assets/**"
  - "tools/art/**"
  - "docs/art-prompts.md"
  - "frontend/scripts/{import-art,generate-cards,pattern,shrink-app}.mjs"
---

# Art

How each kind is made, the prompts and the bar to pass: `docs/art-prompts.md`.

- Source images live in `assets/`, committed; work files go to `assets/work/`, gitignored. `pnpm import-art` writes the WebPs in `frontend/static/`: never edit those by hand.
- The avatars are SVG drawings made by scripts (§1.5): the bodies are `assets/bases/<id>.svg`, the faces `tools/art/cast/<id>.py` over the shared `kit.py`; Tiburón, the reference for the cast, is whole in `tools/art/tiburon.py`.
- Change those, never the SVGs in `assets/avatars/`.
- The story mode's cast (relatives of the ten, the pupils' outfits, Roca as champion) reuse those faces and are dressed by `cast/wardrobe.py`, `cast/outfits.py` and `cast/mundial.py` (the current cast's Mundial outfits) and `cast/skins.py` (looks kept for later, given by nothing yet), and the shop's skins by `cast/skins_stick.py`, `skins_puffy.py` and `skins_full.py` (one file per build of body), with no file in `assets/bases/`; those in the story are in `STORY_CAST` (`lib/avatar/storyCast.ts`), those sold in `SKINS` (`lib/avatar/skins.ts`), and not in `CHARACTERS`.
- A resting face is calm: relaxed brows and a closed mouth with a half-smile, the same in the whole cast but for Tiburón and Calculadora, whose own is longer and steeper (`smug` in the kit).
- The Spanish cards are made with an image model, and the comodines are painted figures on the deck's own card (§2.4). The English deck is drawn whole by a script (§2.7).
- Suits, badges, textures, the logo and the app's icon come from `frontend/scripts/generate-cards.mjs`.

- The app has its own copy of all of it, smaller (`frontend/scripts/shrink-app.mjs`). There a seña is only what changes of the face: an `<img>` that shows one needs `behind` (`lib/avatar/face.ts`) in its style.

## Commands

- Draw the avatars: `uv run tools/art/draw_cast.py [id...]` and `uv run tools/art/tiburon.py`, then `cd frontend && pnpm import-art --only avatars/<id>`.
- Import approved art: `cd frontend && pnpm import-art [--partial] [--only hub]`.
- Cut out or edit a painted avatar: `uv run tools/art/avatars.py --help`.
- Redraw the English deck: `uv run tools/art/english_deck.py`, then import it.
- Small drawings, textures and icons: `cd frontend && pnpm gen-cards`. The mahjong tiles: `pnpm gen-mahjong`. The pages' paper: `pnpm gen-pattern`.
