# Art prompts: avatars, señas and cards

The cards and the first drawings of the avatars are made with an image model from the prompts below. The ten avatars in use are drawn again in SVG by scripts (§1.5), so this workflow for avatars is for a new character, or for a painted one. Source art lives in `assets/` at the repo root and is committed with the imported WebPs in `frontend/static/`; only work files (`assets/work/`) are gitignored.

## Workflow

**Avatars.** The model returns galleries: grids of cells, usually 3×3, often with a fake checkerboard baked into the pixels. `tools/art/avatars.py` turns them into sprites (run it with `uv run`; it brings its own dependencies):

1. **Start a character** from its base image and a first gallery:
   `uv run tools/art/avatars.py init <id> --base <base image> --sheet <gallery>`.
   The frame is that gallery's head-and-shoulders cell (`--ref-cell`, 6 by default). This writes `assets/avatars/<id>/base.png`, the neutral face in that frame and the table's resting image, and `portrait.png`, the full character for avatar selection.
2. **Process a gallery:** `uv run tools/art/avatars.py sheet <id> <gallery> [--grid 3x3]`.
   - It removes the background from every cell and aligns the cell to the character's `base.png` by the hair/hat silhouette, so the head never moves when a seña plays.
   - A hat cut off by the cell edge is rebuilt from the neutral face.
   - White, checkerboard and black backgrounds are removed, and a uniform grey frame around a cell is stripped. A black background is turned white first, keeping a line-width band next to the drawing as its outline. Black shapes touching it (headphones) can't be told apart from it, so for those cells the body below the chin is rebuilt from the neutral face. The tool warns about any cell it can't cut out. White or checkerboard backgrounds still give the cleanest results.
   - Output goes to `assets/work/<id>/`: one PNG per cell, plus `<gallery>-review.png` showing the neutral and every cell at 200 px and at the table's 80 px.
3. **Edit** instead of regenerating when the model keeps failing. Image models rarely put a wink or a mouth corner on the requested side, and can't keep a hat or a moustache while changing what's under it. `tools/art/avatars.py` has four editing commands; all of them write a candidate and a review sheet:
   - `mirror`: replace a box with its reflection across the face's own symmetry axis (03 from 04, 02 from a wink on the wrong eye).
   - `lift`: move the brows up (01), when they're clear of hats and hair.
   - `patch`: copy a box from another image, usually the neutral face, to fix one part of a good cell.
   - `overlay`: erase strokes, then draw features from an SVG with Inkscape (brows over a hat, a mouth under a moustache).
   - `realign`: re-frame a variant by its line art when a rebuilt hat top fooled the alignment.

   `uv run tools/art/avatars.py --help` explains each one. Tips for boxes: for a mirror, use a mouth-only box when the eyes are symmetric. When one brow is raised, take brows, eyes and mouth together, or the flipped mouth corner lands on the other eye. Use `--exact` with one box per eye when hair crosses an eye.
4. **Review** each candidate against the bar below, then copy the one that passes to `assets/avatars/<id>/<seña>.png`. That folder holds only final images: base, portrait and the eight señas per character. Work files stay in `assets/work/`, which you can delete at any time.

**Cards.** Save them as `assets/cards/<name>.svg` (names in §2.5); they need no processing.

Then run `cd frontend && pnpm import-art`. It lists missing or misnamed files and writes nothing until the set is complete; `--partial` imports what is there, and `--dry-run` only reports what is missing or misnamed. Avatar variants are not trimmed, because they share the frame. Check the result in the app (`make dev`) and commit `frontend/static/avatars/` and `frontend/static/cards/`.

### Review bar (avatars)

A cell is approved only if all of these hold:

- **Right gesture, and only that one.** For example, an 01 with the mouth open also reads as 07. A hand gesture or closed eyes (the old 11) is not a seña.
- **Right side** (C.1). The character's right is the image's left: 02 winks the eye on the image's left, 03 pulls the corner toward the image's left, and 04 toward the image's right.
- **Readable at 80 px** next to the neutral face. Check the bottom row of the review sheet. Moustaches and hair easily hide mouth señas.
- **Same character and frame:** outfit, colours and props match, and nothing is cut off in the aligned frame.

Total: **100 avatar images** (10 characters × 9, plus a portrait each) and **51 cards** (48 + 2 comodines + dorso). The English deck (55 cards) is drawn by code instead (§2.7).

---

## Part 1: Avatars

### 1.1 Style guide (paste at the top of every avatar prompt)

> Character portrait in a **pngtuber style**: a cute, expressive **stickman** with a big round head (about 45% of the image height), a simple thin stick body, stick arms and round mitten hands. Thick clean dark outlines (#2b2b2b), flat colours with one soft cel-shading tone, small blush marks. Bust shot from the waist up, facing the viewer straight on, **centred on a fully transparent background**, square 1024×1024. The whole head and both arms are inside the frame. Both hands rest in front of the chest holding a small fan of three face-down cards with dark red backs. The face is large, clear and **never covered** by hands, hair, glasses lenses or props. No text, no logo, no background scenery, no drop shadow.

Why these constraints:

- The reglamento forbids covering the face (Anexo C.1), and señas must read at the table's size of about **80 px**. Faces must stay big and uncluttered, and eyebrows, eyes, mouth and nose must stay clearly visible.
- Every seña is a facial gesture. There is no 08, 09, 10 or 11 (C.3).
- Use the same framing and scale for every character so the table looks even. The import script trims empty margins and fits each image into 512×512.

### 1.2 The characters

Poker-table archetypes with a truco flavour. Each character's **base** prompt is the style guide plus the sheet below. Keep the sheet's colours and props in every variant.

| #   | id (folder)   | Archetype                                           | Character sheet                                                                                                                                                                                                                                                                                              |
| --- | ------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | `tiburon`     | The shark: calm, calculating, always a step ahead   | Slicked-back black hair with one loose strand, a toothpick in the corner of the mouth, a **smug half-smile** and half-lidded confident eyes. Charcoal waistcoat over a white shirt with rolled sleeves. Accent colour deep teal #1f6f78.                                                                     |
| 2   | `maniaca`     | The maniac: loose, aggressive, raises everything    | A big wild cloud of magenta hair held back by a yellow bandana, a **huge toothy grin**, sparkly wide eyes, a freckle across the nose. Oversized orange bomber jacket. A tiny lightning-bolt earring. Accent colour hot orange #e8642c.                                                                       |
| 3   | `roca`        | The rock: an old-timer who only plays premium hands | Older stickman with a black **boina** (flat beret), a thick white walrus moustache that does **not** cover the lips, bushy white eyebrows, a calm stern stare. Brown cardigan over a light shirt. A small mate gourd with a bombilla tucked against the chest beside the cards. Accent colour olive #6b7a3a. |
| 4   | `novato`      | The fish: nervous beginner, tells everywhere        | Light-blue knit **beanie** with a pom-pom, big round anxious eyes, a single sweat drop on the temple, a wobbly unsure smile. Baggy green hoodie with the strings uneven. Accent colour mint #5bbf9a.                                                                                                         |
| 5   | `calculadora` | The pro: counts every card, all maths               | Neat bob haircut in dark purple, **round thin-rimmed glasses with clear lenses** (eyes fully visible), a focused raised-corner smirk, headphones resting around the neck. Grey zip hoodie. A small pencil behind one ear. Accent colour violet #7a4f9a.                                                      |
| 6   | `fanfarron`   | The showman: loud, bluffs for fun                   | Wide-brimmed **gaucho hat** tipped back (it must not shade the eyes), a wide closed-mouth showman grin with one eyebrow cocked, a gold chain over a red neckerchief, a puffed-out chest. A white shirt with a dark leather vest. Accent colour gold #d19a2a.                                                 |
| 7   | `cabulera`    | The superstitious one: plays by rituals and lucky charms | Auburn space buns tied with red **cintas rojas**, short bangs well above the brows, a four-leaf clover hair clip, simple dot eyes. Cobalt cardigan over a cream top, a gold horseshoe pendant, a red thread round one wrist. Accent colour cobalt #2f5fb3. |
| 8   | `sombra`      | The ghost: quiet and unreadable, slow-plays a big hand and springs the trap | Noir mood. A charcoal **fedora** with a crimson band, tipped back so the brim sits well above the brows, a face-down card tucked in the band. Short black hair, cool pale skin, clean-shaven, a flat poker-face mouth. A slate-grey trench coat with the collar up (below the chin), a black shirt, a thin crimson tie. Accent colour crimson #9e1b2c. |
| 9   | `cazadora`    | The drifter: an easy-going bounty hunter who plays hunches and loves a long shot | 1990s-anime space-western mood. Messy shoulder-length **silver-white hair** swept back into a low loose ponytail, no fringe, warm tan skin. A worn burgundy flight jacket with a cream shearling collar and a ringed-planet patch, a dusty-orange scarf, a brass saxophone pin, a ringed-planet earring. Accent colour burgundy #8a2a3a. |
| 10  | `voltio`      | The glitch: plays fast and bluffs in sudden bursts, nobody finds the pattern | Neon-grid mood. Spiky **platinum hair** swept up off the forehead with one electric-cyan streak, cool light skin. A matte black high-collar jacket with crisp cyan circuit lines on its seams (no glow on the face or background), magenta cuffs, a glowing cyan earpiece, a hexagon pin. Accent colour electric cyan #19d3f0. |

Base prompt template:

> [style guide] Character: [character sheet]. Neutral resting expression for this character, eyes open, mouth closed, both hands holding the cards in front of the chest.

**Note on resting faces:** each base must leave room for every seña to read as a _change_. The resting mouth should be closed and roughly neutral for the character. The eyes should be open and the eyebrows relaxed.

### 1.3 The 9 variants per character

Make each variant as an **image edit of that character's `base`** with an edit-capable model (for example Gemini image editing, gpt-image edit or FLUX Kontext). Start every edit with:

> Edit this image. Keep the character, pose, colours, outfit, props, framing, scale and transparent background **exactly identical**. Change only this:

and then add the line from the table. Keep señas **subtle but clearly readable at small size**: a natural table gesture, not a cartoon exaggeration.

**Right and left are the character's own (Anexo C.1).** The character faces the viewer, so **the character's right side is on the viewer's LEFT**. For the wink (02) and the mouth corners (03, 04), the prompts name **only the side of the image**. When the first batch said "the character's right" or "the viewer's left", the model put every one of them on the image's right. Check those three by eye: a wink on the image's right is seña 02 done wrong.

| File (`assets/avatars/<id>/…`) | Seña (Anexo C.2)     | Edit line                                                                                                                                                                                                          |
| --------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `base.png`                              | none                 | (the base image itself)                                                                                                                                                                                            |
| `sena_01.png`                           | 01: as de espadas    | Raise **both eyebrows** clearly higher than in the base, eyes a little wider. **The mouth stays exactly as in the base, closed** (an open mouth is seña 07). The change must be obvious next to the base at 80 px. |
| `sena_02.png`                           | 02: as de bastos     | Close **only the eye on the LEFT side of the image** in a curved wink line. The eye on the right side of the image stays fully open.                                                                               |
| `sena_03.png`                           | 03: siete de espadas | Slide the mouth toward **the LEFT side of the image**: the mouth corner on the left side of the image moves outward and slightly up. The corner on the right side of the image stays put.                          |
| `sena_04.png`                           | 04: siete de oros    | Slide the mouth toward **the RIGHT side of the image**: the mouth corner on the right side of the image moves outward and slightly up. The corner on the left side of the image stays put.                         |
| `sena_05.png`                           | 05: cualquier tres   | **Gently bite the lower lip**: the upper teeth show a little, resting on the lower lip.                                                                                                                            |
| `sena_06.png`                           | 06: cualquier dos    | **Pucker the lips forward** into a small round kiss shape.                                                                                                                                                         |
| `sena_07.png`                           | 07: anchos falsos    | **Open the mouth slightly** into a small relaxed oval, as if about to speak.                                                                                                                                       |
| `sena_12.png`                           | 12: buen envido      | **Wrinkle the nose**: short crease lines on the bridge, the cheeks pushed up a little. The eyes stay open.                                                                                                         |

### 1.4 Review checklist (per character)

- [ ] All 9 files share the same outfit, colours, props, framing and scale. Flip through them quickly: only the seña should "move".
- [ ] Wink and mouth-corner señas are on the **correct side** (character's right = viewer's left).
- [ ] Each seña is visible when the image is shrunk to 80 px, but it is not a cartoon grimace.
- [ ] The face is never covered, and the background is transparent.


### 1.5 The avatars drawn in SVG

All ten avatars in use are vector drawings made by scripts, each over the painted one that it replaced. An avatar is one drawing of named parts: a seña changes only the parts of the face that it moves, so the head, the hair and the clothes are the same in all its images. Tiburón is the reference for the whole cast (line, shading, how each seña looks and how clear it is).

- **The body** (hair, hat, clothes, hands and cards, with no face) is `assets/bases/<id>.svg`: one path per colour, from back to front, over a silhouette in the colour of the ink. They were traced from the painted avatars and cleaned by hand; edit them in Inkscape or as text. `face-area`, the last path, has no fill: it says where the skin of the face is, and the face is cut by it, so that brows and eyes go behind the hair and the hat.
- **The face** is `tools/art/cast/<id>.py`: its colours, the resting face, how it moves in each seña and the square of the table (`frame`). `tools/art/cast/kit.py` has what they share: the ink lines, the four kinds of eyes, the brows, Tiburón's mouths for the señas and the wrinkles of 12.
- **Tiburón** is drawn whole by `tools/art/tiburon.py`, hair and clothes too, with the same kit.

**The resting face is neutral** (only Tiburón keeps his faint half-smile): the mouth closed and straight, the brows relaxed, both eyes the same. What makes the character is the kind of eyes, the brows' shape, the hair and the clothes, never a gesture: a smile, a raised brow or a squint at rest looks like a seña. The portrait is the resting face too.

To change one:

1. **Change** the face file, the kit or the body, never the SVGs in `assets/avatars/`.
2. **Draw:** `uv run tools/art/draw_cast.py [id...]` (all but Tiburón) or `uv run tools/art/tiburon.py`. They write `assets/avatars/<id>/`: the base, the eight señas and the portrait.
3. **Import:** `cd frontend && pnpm import-art --only avatars/<id>`, and commit both folders.
4. **Review** against the bar above, at full size and at 80 px. Look for the right side in 02, 03 and 04. In 03 to 07 nothing may hide the mouth: Tiburón's toothpick goes away and Roca's moustache moves up.

To add one, paint its base with the prompts above on a plain white background, asking also for a head perfectly level and symmetric, both eyes open and looking straight ahead, a clear band of forehead between the hair or the hat and the brows, and plain skin around the eyes, the nose and the mouth. Then draw its body over it with the same layers, and copy the face file of the character with the most similar eyes.

---

## Part 2: Cards

### 2.1 Deck style guide (paste at the top of every card prompt)

> A single playing card from a **Spanish 48-card deck (baraja española)**, front view, filling the whole image edge to edge, portrait **2:3 at 800×1200**. Warm cream paper (#fbf7ee) with a subtle printed texture, rounded corners, a thin dark outline. Hand-drawn illustration style with clean ink lines and flat colours with soft shading, matching a cosy cartoon card table. Suit colours: **oros** golden yellow #c9961a, **copas** red #b3261e, **espadas** blue #1f4e8c, **bastos** green #2e6b30, with gold #e0b43a accents. The card **number appears in the top-left and bottom-right corners** in a serif numeral. A thin decorative frame runs around the border, interrupted by the traditional **pinta gaps** for the suit: oros no gap, copas one gap, espadas two gaps, bastos three gaps. No text other than the numerals, no watermark.

### 2.2 Number cards 1–9

> [deck style guide] The card is the **[N] de [suit plural]**. Show **exactly [N]** [suit symbol] symbols arranged symmetrically in the traditional Spanish-deck layout. [extra]

Suit symbols:

- **oros**: a gold coin with a sun face/rays.
- **copas**: a red goblet/chalice.
- **espadas**: a blue straight sword, point up.
- **bastos**: a green wooden club/cudgel with knots.

Extras:

- **1 (as)**: one large ornate central symbol inside a laurel wreath. **1 de espadas** (the ancho de espadas, the top truco card) is the most ornate. **1 de bastos** is the second most ornate.
- **2–9**: plain pips, no wreath. Espadas and bastos crossed or interlaced in the traditional way where the layout calls for it.

**Count the pips on every card before saving.** Image models often draw the wrong number. Reroll any card whose count is off.

### 2.3 Figures: sota (10), caballo (11), rey (12)

Draw them in the same cartoon-ink style, as full-length figures (not mirrored halves, as in a Spanish deck). Each one holds or shows the suit symbol clearly:

- **10 sota**: a young page standing, holding the suit symbol.
- **11 caballo**: a rider on a horse, holding the suit symbol.
- **12 rey**: a crowned king standing with a cape, holding the suit symbol.

> [deck style guide] The card is the **[10/11/12] de [suit plural]**: [figure description], holding [suit symbol], dressed in [suit colour] and gold.

### 2.4 Comodines and dorso

- **`comodin-1.png`**: > [deck style guide, without the corner numerals] A **comodín** (joker) card: a grinning jester in a red and gold harlequin outfit, juggling the four suit symbols (coin, goblet, sword, club).
- **`comodin-2.png`**: > [same] A second, different **comodín**: a jester in a burgundy and gold harlequin outfit, doing a handstand and balancing a goblet on one foot, the other three suit symbols flying around him.
The model paints a whole card; only its figure is kept. Save the two paintings in `assets/work/` and run `uv run tools/art/comodines.py <comodín 1> <comodín 2>`: it turns each painting's paper into transparency, drops its frame and corner ornaments, and puts the figure on the deck's own card (paper, frame, a gold star in two corners in place of the numerals), embedded as a 256-colour PNG in `assets/cards/comodin-{1,2}.svg`. Check the cut-outs in `assets/work/comodines.png`, then run `pnpm import-art --partial` and commit only the two `comodin-*.webp` (the import re-encodes the other cards too).
- **`dorso.png`**: > A playing-card **back**, portrait 2:3 at 800×1200, filling the whole image edge to edge, rounded corners. A repeating **dark oxblood (#8e1b17) and gold (#e0b43a) rhombus pattern** with small gold dots, a double gold frame, and a central cream oval medallion holding a small blue sword. It must be **symmetric under 180° rotation**, with no text.

### 2.5 File names (`assets/cards/…`)

| Files | Count |
| --- | --- |
| `<suit>_<NN>.svg` for suit = `espadas`, `bastos`, `oros`, `copas` and NN = `01`…`12` (e.g. `espadas_01.svg`, `copas_12.svg`) | 48 |
| `dorso.svg`, or `card-back.jpg` (a painted back; wins over the SVG, cropped to the card and rounded by the import, see `crop` in `import-art.mjs`) | 1 |
| `comodin-1.svg`, `comodin-2.svg` (optional: truco plays without them) | 0–2 |

SVG is the source format, at 800×1200 (a raster PNG/JPG with the same name also works). `pnpm import-art` renders each card to `frontend/static/cards/<n>-<suit>.webp` at 400×600. The app serves WebP rather than SVG because the cards' paper texture is an SVG filter, which is slow to repaint with many cards on the table. Each SVG must be self-contained, with no references to other files.

The mahjong tiles aren't made with the image model: `cd frontend && pnpm gen-mahjong` draws them as SVG into `frontend/static/mahjong/` (`frontend/scripts/mahjong-tiles.mjs`; the Chinese characters are outlines of Noto Serif TC, OFL, taken by `tools/art/mahjong_glyphs.py`).

### 2.6 Review checklist

- [ ] The pip count matches the number on every 1–9 card.
- [ ] The corner numerals are correct and the suit colour and pinta gaps match the suit.
- [ ] All 51 cards share the same paper, frame and line style.
- [ ] The cards are readable at the table's size (about 96 px wide).

### 2.7 The English deck

52 cards, two jokers and a back, for canasta and other games with this deck. No image model: `tools/art/english_deck.py` draws every card as vector shapes, on the Spanish deck's paper and frame, with its ink line, palette and faces.

1. Change the drawing in the script and run `uv run tools/art/english_deck.py`. It rewrites `assets/cards/english/`: `<suit>s_<NN>.svg` for suit = `spade`, `heart`, `diamond`, `club` and NN = `01` (ace) … `13` (king), `joker-red.svg`, `joker-black.svg` and `back.svg`. It needs Liberation Serif Bold (`--font` says where) to outline the corner letters; the SVGs need no font.
2. Run `cd frontend && pnpm import-art --partial`. It writes `frontend/static/cards/english/<n>-<suit>.webp`, `joker-{red,black}.webp` and `back.webp`. It re-encodes the other cards too: commit only the English ones.

In the app, `$lib/englishCards.ts` has the deck and `EnglishCard.svelte` shows a card. The service worker caches it with the rest of the art, so games with this deck play offline.

What a change keeps:

- Suits are black and red only, on the pips, the indices and the frame. The clothes take the colour of the Spanish suit each one matches (picas blue, corazones red, diamantes gold, tréboles green).
- The index (letter and suit) is in the left column, clear of the pips and the court's panel, so a fanned hand reads by it.
- Indices, courts and jokers read the same both ways up; the back is identical upside down, so a turned card gives nothing away.
- The names games give wild cards hold: the king of hearts has his sword behind his head and no moustache, the king of diamonds has an axe, and the king of diamonds and the jacks of spades and hearts have one eye closed.

## Part 3: The table (room, felt, wood)

Optional: without these the table falls back to CSS gradients. Put them in `assets/ui/` and run
`pnpm import-art --partial`; they are written to `frontend/static/ui/*.webp`. Then name each
one in the CSS that uses it (`.scene` and `.felt` in `GameTable.svelte`, `.felt-inset` in
`app.css`): the CSS doesn't name them while the files don't exist.

### 3.1 Style guide

Warm, slightly painterly realism that matches the avatars and cards: an old Buenos Aires
club or bodegón at night, amber lamp light, deep greens and browns. No text, no logos, no
people in focus. Nothing busy in the centre: the table and the cards go on top.

### 3.2 Prompts

- **`bg-room.png`** (1920×1080): > [style guide] An out-of-focus interior of an old club at night, seen from a seat at a card table: wooden panelled walls, a bar with bottles far behind, hanging lamps with warm amber light, other card tables blurred in the background. Strong depth of field, dark vignette at the edges, the centre slightly darker so a table can sit on top.
- **`felt.png`** (1024×1024): > A **seamless, tileable** texture of dark green billiard felt (#1f6b38), seen straight from above, evenly lit, with fine fibres and very subtle noise. No seams, no lighting gradient, no shadows, no objects.
- **`wood.png`** (1024×1024): > A **seamless, tileable** texture of dark lacquered mahogany for the rim of a card table, seen straight from above, horizontal grain, a soft varnish sheen, evenly lit. No seams, no knots near the edges, no objects.

Also in `assets/ui/` (optional): `pattern.jpg`, the page background (a faint cream fileteado
pattern).

### 3.3 Review checklist

- [ ] `felt.png` and `wood.png` tile without visible seams (check a 3×3 tiling).
- [ ] The cards and the green chips stay readable on top of the felt.
- [ ] `bg-room.png` has nothing sharp or bright in the middle third.

## Part 4: Music and sound effects

Optional: a missing file stays silent. Put them in `assets/audio/` as `.ogg` (or `.mp3`/`.wav`
with ffmpeg installed) and run `pnpm import-art --partial`; they are written to
`frontend/static/audio/<name>.ogg`. The import cleans every sound up (see `AUDIO` in
`frontend/scripts/import-art.mjs`): music is trimmed of silence, faded and normalised to −16 LUFS
in two passes; effects are cut to a window of the source (`trim`, in seconds; re-check it with a
waveform when you replace a source), high-passed, denoised, faded and brought to about −12 LUFS
with a limiter at −1 dBFS. Intermediate WAVs go to `assets/work/audio/`.

Truco brings `music-*` and songs of its own; `menu-1..3` and `settings` are the menus' playlist
(`songs.ts`). Every other game's music isn't imported: it is written as
scores and recorded with `pnpm music` (`.claude/rules/music.md`).

| File | What | Length |
| --- | --- | --- |
| `music-1.ogg` | Instrumental lo-fi milonga/tango for a club at night: bandoneón, guitar, soft double bass, brushes. Calm, no vocals, loops cleanly. | 2–3 min |
| `music-2.ogg` (optional) | A second track in the same mood, a little more upbeat. | 2–3 min |
| `menu-1.ogg` … `menu-3.ogg` | Music for the menus (home, new game, rules, bots). | 1–2 min |
| `settings.ogg` | Music for the settings page. | 2–3 min |
| `turn.ogg` | A soft chime: it's your move. | < 2 s |
| `card.ogg` | A card slapped onto felt. | < 0.4 s |
| `shuffle.ogg` | A riffle shuffle of a small deck. | ~1.5 s |

## Part 5: The hub's matchboxes

One picture per game for the hub (`/`). Truco, the first one, is a whole matchbook; the others are flat labels printed on the drawn box. Until a game's is painted, its box shows the label drawn as SVG in `frontend/src/lib/<id>/label.ts`. A game's name is the same in every language, so it is painted into the picture; a renamed game needs its label painted again.

1. Attach `assets/hub/chinchon.jpg` as the style reference and send the style guide with the game's lines.
2. Save the picture as `assets/hub/<id>.jpg` (or `.png`).
3. Write `frontend/src/lib/<id>/painted.json` (`{"shape":"label","width":800,"height":533}`) and run `cd frontend && pnpm import-art --only hub`, which writes `static/hub/<id>.webp` (800 wide), `<id>-small.webp` (480) and `<id>-tiny.webp` (320). A 3:2 picture is 800 × 533. A `book`, like truco's, is cut out of its plain background instead.

### 5.1 Style guide (paste at the top of every label prompt)

> Flat artwork for a vintage matchbox label, as printed in Buenos Aires around 1955, seen straight on. Landscape 3:2, 1536×1024, a flat coloured picture with a thin cream paper border all around, filling the whole image. If a label is attached, make this one look printed by the same shop: same line, inks, paper and lettering. Bold simple shapes with a thick, slightly uneven black ink line, and only three or four flat inks on cream paper. The colours land a little off their outlines, as in cheap old printing, with light paper grain and no gradients. One big funny idea that still reads when the picture is 150 pixels wide. The name is hand-painted sign lettering, fat, a bit crooked and part of the drawing. It must stand out at a glance: a light colour on a dark or strong ground, or the reverse, always with a thick black outline around the letters and nothing busy behind them. The only text in the image is the name given below, spelled exactly like that, accents included: no other words, numbers, logos or signature. Don't draw a matchbox, matches, a table, a mockup or a shadow around the label. Keep faces and lettering away from the outer 5% of the image.

### 5.2 Labels

- **`escoba`**: > [style guide] Scene: A straw broom has come alive and dances a tango by itself, bent back with drama, sweeping up a wave of gold coins with sun faces that fly off the floor. Layout: The broom crosses the left half diagonally, the name in two lines on the right, with the 15 very big. Inks: deep blue background, yellow straw and coins, red handle, cream. Text: "Escoba de 15"
- **`chinchon`**: > [style guide] Scene: A pair of tailor's scissors with eyes and a smug grin snips through a neat fan of cards with red goblets on them, while two hands were still putting the cards in order. The fingers spread in shock. Layout: The scissors come in from the left, the fan is on the right, the name runs along the bottom. Inks: bright red background, yellow lettering, cream cards, a little blue. Text: "Chinchón"
- **`conga`**: > [style guide] Scene: Two conga drums are sisters. The older one stands stiff and offended with crossed arms. The younger one, in front, dances with one leg in the air and wears a gold coin with a sun face as an earring. Layout: The sisters on the left half, the name on the right, tilted as if it danced too. Inks: emerald green background, yellow and red drums, cream lettering. Text: "Conga"
- **`chancho`**: > [style guide] Scene: A very pleased pink pig in a shirt and braces slams its trotter down so hard that everything jumps: four identical playing cards, a glass and its own ears. Layout: The pig's face and trotter fill the picture, seen from the front. The name along the bottom, shaking from the blow. Inks: pink background, darker pink pig, red accents, cream lettering, black. Text: "Chancho va"
- **`casita`**: > [style guide] Scene: A little house with legs and a burglar's mask tiptoes away at night with a smaller house, wide awake and furious, tucked under its arm. Its chimney smokes from the effort. Layout: The thief on the left, walking out of the picture, the name in two lines on the right. Inks: yellow background, red roof, cream lettering and walls, black. Text: "Casita robada"
- **`canasta`**: > [style guide] Scene: A wicker basket stuffed with playing cards until it bursts at the seams, eyes shut, cheeks full, trying to fit one more in. A white-gloved hand sneaks in from the corner to pinch the pile. Layout: The basket in the centre, the cards fanning out of it, the name across the bottom. Inks: sky blue background, yellow wicker, red band and hearts, black spades, cream. Text: "Canasta"
- **`poker`**: > [style guide] Scene: The ace of spades itself, a huge black spade with thin arms, wears red sunglasses and keeps a perfectly blank face. Behind its back it crosses its fingers. A tower of plain chips leans dangerously beside it. Layout: The spade on the left, chips and name on the right. Inks: black background, cream spade outline, red glasses and chips, yellow lettering. Text: "Póker"
- **`domino`**: > [style guide] Scene: A row of black dominoes with cream dots is falling one onto the next. The last one, still standing, has grown legs and runs for its life, looking back. Layout: The row falls from left to right across the top two thirds, the name along the bottom. Inks: cream background, red floor, black tiles, cream lettering. Text: "Dominó"
- **`palabras`**: > [style guide] Scene: A sign painter on a wobbly ladder hangs an enamelled shop sign that says the name. One letter has come off its nail and swings upside down from the painter's foot. The painter pretends not to notice. Layout: The sign fills the width of the picture, the ladder at one side. Inks: green wall, blue enamel sign with a yellow border, cream letters, a little red. Text: "Letrero"
- **`generala`**: > [style guide] Scene: A big die is a general: a bicorne hat with a plume, golden epaulettes, a chest full of medals shaped like dots and a very severe look. She salutes with one hand and holds a leather dice cup under the other arm like a helmet. Layout: The general on the left, chest up, the name on the right, slightly tilted. Inks: red background with darker rays, cream die, blue uniform, yellow gold. Text: "Generala"
- **`naval`**: > [style guide] Scene: A battleship folded from squared notebook paper fires a cannon with enormous pride. The shot lands right beside it, and the splash is about to soak it. Its captain is a small pencil with a cap. Layout: The ship fills the right half over big curly waves, the name in two lines at the top left. Inks: cream sky with a plain yellow sun, no rays, blue and sky blue waves, black. Text: "Batalla naval"
- **`solitario`**: > [style guide] Scene: A bearded king from the Spanish deck, crown tilted, sits alone at a tiny café table at night, playing cards against his own shadow on the wall. The shadow is winning and holds its cards up with glee. Layout: The king at the bottom left, his shadow large behind him, the moon at the top right, the name big on the right. Inks: night blue background, yellow moon and crown, red cape, cream. Text: "Solitario"
- **`mahjong`**: > [style guide] Scene: A turtle carries a wobbly pyramid of cream tiles as its shell and walks off with it, very calm. One tile is sliding off the top. The tiles have only simple circles and bamboo sticks on them, no writing. Layout: The turtle fills the upper two thirds, seen from the side, the name along the bottom. Inks: yellow background, green turtle and ground, cream tiles, red dots. Text: "Mahjong"
- **`bolita`**: > [style guide] Scene: Three upside-down cups with faces act innocent: one whistles, one looks at the sky, and the one in the middle sweats with its lips pressed tight. Just behind them, a small ball tiptoes away on two thin legs. Layout: The three cups in a row across the lower half, the name in two lines across the top, with both question marks. Inks: orange background, blue cups, red floor, cream lettering and ball. Text: "¿Dónde está la bolita?"

### 5.3 Review checklist

- [ ] The name is spelled right, accents and question marks included, and there is no other text.
- [ ] The joke and the name both read at 150 px wide, the size of a box on a phone.
- [ ] Any card in sight belongs to the game's deck: Spanish suits, except in canasta and póker.
- [ ] Nothing important touches the edges, and no matchbox or shadow is painted around the label.
- [ ] Beside the others it looks like the same printer made it, and its background isn't its neighbour's.

## Part 6: The words over the table

The words that land on the table after a great play (`.claude/rules/cheers.md`) are stickers, printed by the same shop as the matchbox labels: fat brush lettering in flat inks with a thick black outline, on cream paper cut around the shape. In nearly all of them a match is part of a letter. "Fire" was the first and is the reference for the others.

1. Attach "Fire" as the style reference and send the word's prompt. The background is plain green, so nothing in the sticker may be green.
2. Save each picture as `<word>.png` or `.jpg` in a folder and say where the word's parts are in `tools/cheers/words/<word>.json` (what goes in it is in the tool's docstring).
3. Run `uv run tools/cheers/drawings.py <folder>`: it traces each picture into `static/cheers/<word>.svg`, with every letter, match and flame apart so they can move. Look at the drawing beside the picture.

- **`fire`**: > The word has just been struck alight. The letter "i" is a wooden match: its stick is the stem and its burning red head is the dot, with a bold flame. That flame catches the tops of the other letters as simple flat ink flames, with a few sparks and one curl of smoke.
- **`spicy`**: > The "i" is a wooden match with one flame on its red head and two or three short spark lines at each side. No other fire.
- **`hot`**: > One bold flame rises from the top of the "o", with a loose lick of fire at each side. No other fire.
- **`fireball`**: > The "i" is a wooden match whose head is a round ball of fire, blown to the upper right, with a trail of flat ink flames.
- **`exhaust`**: > The "x" is two crossed wooden matches with burning heads, and a few spark lines around them.
- **`inferno`**: > The capital "I" is one huge wooden match with a roaring flame, spark lines and one curl of smoke. Every other letter is made of fire: flat ink flames in red, orange, yellow and cream.

## Part 7: The voices of the MVP's victory scenes

Each avatar says one of its words at the end of its victory scene (`.claude/rules/victory.md`), always in English. The voices are made outside, in Google AI Studio's speech generation (<https://aistudio.google.com/generate-speech>) with Gemini 3.8 Flash TTS, and imported. Another model will do too: these are a description of the voice, how to say it, and what to say.

1. **Make the voice** with the voice design, from "Voice" below, and keep the same one for all the words of an avatar. If there is no voice design, choose the ready-made voice named beside it.
2. **Fill in the two boxes:** "Style" is how it is said, "Text" is read out word for word. A direction in "Text" would be spoken.
3. **Generate** two or three takes, one speaker, and keep the best. A word that doesn't come out well can be a take of its own, with only that word in "Text".
4. **Download** as WAV. A word has to last less than 1.6 s.
5. **Name the files** `<id>.wav` (the whole take) or `<id>-<word>.wav` (one word, which wins over the take; the ids of the words are in `frontend/src/lib/victory/scenes/<id>.json`), and put them all in one folder.
6. **Import them:** `uv run tools/victory/sounds.py voices <folder>`. It cuts the words, sets them as loud as each other, and changes nothing else. Then write the model and its licence in `frontend/static/audio/LICENSES.md`.

Only the pauses are tags. `<laugh>`, `<sigh>` and the like would be cut as if they were a word more, and there is no tag for a cough: if Sombra's "Ahem." sounds like a word, record a real cough as `sombra-cough.wav`.

### Tiburón (`tiburon`)

Voice (or the ready-made `Algieba`):

```text
A man in his late thirties with a deep, smooth, velvety baritone and a neutral American accent. Unhurried and quiet, very close to the microphone. A dangerous, charming card shark who is always half smiling.
```

Style:

```text
CHARACTER: a card shark who has just won, calm and amused, savouring every word as if it were a bite. Slow and low.
LINES:
- "Delicious.": slow and satisfied, as after a good meal.
- "Still hungry.": low, a threat with a smile.
- "Fresh meat.": amused, he has just seen the next victim.
- "Tasty.": short, almost to himself.
Each line stands alone and lasts under a second and a half. Close, dry studio sound: no music, no echo, no other noises.
```

Text:

```text
Delicious. <long pause> Still hungry. <long pause> Fresh meat. <long pause> Tasty.
```

### Maníaca (`maniaca`)

Voice (or the ready-made `Zephyr`):

```text
A woman in her twenties with a bright, raspy, explosive voice and a neutral American accent. Loud and fast, with big jumps in pitch. A hyperactive cartoon bomb-lover, always about to burst out laughing.
```

Style:

```text
CHARACTER: a cartoon bomb-lover whose bomb has just gone off, gleeful and out of control, with a grin that you can hear. Loud and fast.
LINES:
- "Boom!": a shout of joy, with a long "oo".
- "Sorry!": sung, not sorry at all.
- "Wah-BAM!": the second half is a blow.
- "Again!": begging for it, like a child on a ride.
Each line stands alone and lasts under a second and a half. Close, dry studio sound: no music, no echo, no other noises.
```

Text:

```text
Boom! <long pause> Sorry! <long pause> Wah-BAM! <long pause> Again!
```

### Roca (`roca`)

Voice (or the ready-made `Algenib`):

```text
A man in his seventies with a deep, gravelly, weathered voice and a plain rural accent. Very slow, flat and quiet, with a tired breath. A patient old countryman who has seen it all.
```

Style:

```text
CHARACTER: an old countryman who has won without any effort, dry and unimpressed. Very slow, flat and quiet.
LINES:
- "Patience.": a piece of advice, each syllable in its time.
- "These kids...": a tired breath, shaking his head.
- "Finished?": flat, he was already waiting.
- "Experience.": that explains everything.
Each line stands alone and lasts under a second and a half. Close, dry studio sound: no music, no echo, no other noises.
```

Text:

```text
Patience. <long pause> These kids... <long pause> Finished? <long pause> Experience.
```

### Novato (`novato`)

Voice (or the ready-made `Enceladus`):

```text
A shy young man of about twenty with a light, high, slightly cracking voice and a neutral American accent. Breathless and nervous, going up at the end. A beginner who can't believe his luck.
```

Style:

```text
CHARACTER: a beginner who has won by accident and can't believe it, breathless, his voice trembling and cracking.
LINES:
- "No way!": a gasp, the voice cracks.
- "Mom!": calling her from another room, thrilled.
- "Wow...": whispered, with all the air.
- "Mommy?": small and scared.
- "Me?": a squeak, looking behind him.
Each line stands alone and lasts under a second and a half. Close, dry studio sound: no music, no echo, no other noises.
```

Text:

```text
No way! <long pause> Mom! <long pause> Wow... <long pause> Mommy? <long pause> Me?
```

### Calculadora (`calculadora`)

Voice (or the ready-made `Kore`):

```text
A woman in her late twenties with a cool, precise, slightly nasal voice, perfect diction and a neutral American accent. Even rhythm, almost no emotion. A brilliant, superior statistician.
```

Style:

```text
CHARACTER: a statistician who knew the result before the game began, dry, superior and a little bored, with a hint of a smirk. Even and precise.
LINES:
- "As always.": a plain fact.
- "Obviously.": bored, slightly stretched.
- "So trivial.": weary, on a breath out.
- "Calculated.": crisp, each syllable apart.
Each line stands alone and lasts under a second and a half. Close, dry studio sound: no music, no echo, no other noises.
```

Text:

```text
As always. <long pause> Obviously. <long pause> So trivial. <long pause> Calculated.
```

### Fanfarrón (`fanfarron`)

Voice (or the ready-made `Fenrir`):

```text
A man in his forties with a big, warm, booming baritone and a theatrical transatlantic accent. Long, rolling vowels and a flourish at the end. A vain old-school showman in love with himself.
```

Style:

```text
CHARACTER: a vain showman taking his applause, speaking to the last row of the theatre. Generous, exaggerated and delighted with himself.
LINES:
- "Why always me?": false modesty, delighted.
- "Too easy.": with a chuckle inside the words.
- "Magnificent!": huge, and about himself.
- "You're welcome.": a bow to his public.
Each line stands alone and lasts under a second and a half. Close, dry studio sound: no music, no echo, no other noises.
```

Text:

```text
Why always me? <long pause> Too easy. <long pause> Magnificent! <long pause> You're welcome.
```

### Cabulera (`cabulera`)

Voice (or the ready-made `Leda`):

```text
A woman in her early twenties with a sweet, bubbly, musical voice and a neutral American accent. Warm and playful, she smiles as she speaks. A superstitious girl who trusts her lucky charms.
```

Style:

```text
CHARACTER: a superstitious girl whose lucky charm has just worked, playful and full of wonder, like someone who shares a secret.
LINES:
- "Lucky!": a little jump of joy.
- "Destiny.": mysterious, half whispered.
- "Knock on wood!": quick and playful.
- "It was written.": a fortune teller, slow.
Each line stands alone and lasts under a second and a half. Close, dry studio sound: no music, no echo, no other noises.
```

Text:

```text
Lucky! <long pause> Destiny. <long pause> Knock on wood! <long pause> It was written.
```

### Sombra (`sombra`)

Voice (or the ready-made `Charon`):

```text
A man in his forties with a very low, hoarse, whispery voice and a neutral American accent. Almost a whisper, close to the microphone, hardly moving his lips. A cold, silent detective from an old black-and-white film.
```

Style:

```text
CHARACTER: a silent detective in the dark, cold and unreadable, almost a whisper, with no emotion at all.
LINES:
- "Ahem.": not a word: one short, dry cough with the mouth closed.
- "Boo.": deadpan, not trying to scare anybody.
- "Hm.": a low grunt with the mouth closed.
- "Shhh.": soft, one second long.
Each line stands alone and lasts under a second and a half. Close, dry studio sound: no music, no echo, no other noises.
```

Text:

```text
Ahem. <long pause> Boo. <long pause> Hm. <long pause> Shhh.
```

### Cazadora (`cazadora`)

Voice (or the ready-made `Gacrux`):

```text
A woman in her late thirties with a low, husky, confident voice and a slight western drawl. Relaxed and unhurried. A cool, sly bounty hunter of the space frontier.
```

Style:

```text
CHARACTER: a bounty hunter who has just finished the job, cool, tough and sly, with a wink in every word. Relaxed and low.
LINES:
- "Exterminated.": reporting it, blowing the smoke off the gun.
- "Mission accomplished.": cool, to the radio.
- "Gotcha.": with a half smile.
- "Bounty collected.": satisfied, counting the money.
Each line stands alone and lasts under a second and a half. Close, dry studio sound: no music, no echo, no other noises.
```

Text:

```text
Exterminated. <long pause> Mission accomplished. <long pause> Gotcha. <long pause> Bounty collected.
```

### Voltio (`voltio`)

Voice (or the ready-made `Puck`):

```text
A young man of about twenty with a quick, bright, cheeky voice and a neutral American accent. Fast and punchy, with clipped endings. A cocky online gamer in the middle of a stream.
```

Style:

```text
CHARACTER: a cocky gamer who has just won live on stream, electric, teasing and full of himself, with a smirk that you can hear. Fast.
LINES:
- "Gee gee.": the letters GG, quick, one after the other.
- "Easy.": drawn out and smug: "eeeasy".
- "Noobs.": a scoff.
- "Noobies.": mocking, as to a baby.
- "Lag?": fake concern, going up.
Each line stands alone and lasts under a second and a half. Close, dry studio sound: no music, no echo, no other noises.
```

Text:

```text
Gee gee. <long pause> Easy. <long pause> Noobs. <long pause> Noobies. <long pause> Lag?
```
