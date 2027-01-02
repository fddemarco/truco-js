---
paths:
  - "frontend/src/lib/cheers/**"
  - "frontend/src/lib/*/cheers.ts"
  - "frontend/src/lib/*/scores.json"
  - "frontend/static/audio/cheers/**"
  - "frontend/static/cheers/**"
  - "tools/cheers/**"
  - "tools/scores/**"
---

# The words over the table

- After a great play one of Ignitro's words bursts over the table and a voice says it: level 1 Spicy or Hot, level 2 Fire, Fireball or Exhaust, level 3 Inferno (`lib/cheers/words.ts`).
  They are the brand's, so they are written and said in English in every language, and they don't go in `messages.ts`.
- **Each game scores its own moves, from 0 to 3**, in `lib/<game>/cheers.ts` (`GameCheers`, `lib/cheers/grade.ts`); 0 shows nothing. How it scores them is up to the game.
  The game's page hands it to `TableShell` (`cheers`), so a table loads only its own.
  Only games whose rules say what each play is worth have the file: the others have no words.
- **They have to stay rare:** about 10% of the plays reach level 1, 5% level 2 and 1% level 3.
  The games so far do it with `byPercentile` (`lib/cheers/percentile.ts`): the points of a play against the game's own table of the bots' plays, `lib/<game>/scores.json`.
  `tools/scores/measure.py` writes it from `tools/scores/<game>.py`, which works out the same points as the game's `cheers.ts`: change both together and measure again (`cd backend && uv run python ../tools/scores/measure.py <game>`).
  When the same points are rarer in some kinds of play than in others, `plays` gives `(kind, points)` and the file has a table per kind.
- **Truco's play is a hand,** by the points the team wins it by (its own less the rivals'), against the table of its kind and players (`full-table-4`, `pica_pica-6`...): a pica-pica adds up a duel per pair, so more players win it by more.
- Only plays of this device's seats and their partners count, never a rival's or, for who only watches, anyone's.
  After a word, only a higher level gets another for 45 s (`REST_MS`).
- The player switches them off in the settings (`profile.cheers`, on by default; `lib/components/CheersSettings.svelte`): no word, no voice, and nothing is fetched.
- `CheerLayer.svelte` watches the beats; `cheer.svelte.ts` holds the word on screen and its rest; `CheerBurst.svelte` draws it (`burst.ts`: its drawing and what flies out).
  It takes no clicks, is hidden from screen readers, follows the animations' speed down to a time that can be read, and only fades with reduced motion.
- **Each word is an SVG in parts,** `static/cheers/<word>.svg`, traced from a painted sticker in the style of the hub's matchbox labels (`docs/art-prompts.md` Part 6).
  `tools/cheers/drawings.py` writes it from the picture and `tools/cheers/words/<word>.json`, which says where its matches, flames and smoke are. Never edit the SVG by hand.
  A new word needs its drawing, its recording and its place in `WORDS`.
  The parts are groups with a class (`paper`, `letter`, `match`, `flame`, `ball`, `spark`, `smoke`) and `--i`, their turn. `CheerBurst.svelte` moves them, so the timing is changed there, for every word at once.
  Only the flicker of the flames is in the file (`<animate>`): each is drawn a few times over.
  The SVG goes in the page itself, because an `<img>` hides its parts.
  It is slammed on the table, its letters pop up, the matches light, sparks jump, and it burns away from below. Flat inks only: no glow, gradients or rays of light.
- **The voice** is `static/audio/cheers/<word>.ogg`, at the effects' volume, fetched when it is first said.
  `tools/cheers/voice.py` records it (the model and its licence are in its docstring and in `static/audio/LICENSES.md`): run it again after changing a word.
