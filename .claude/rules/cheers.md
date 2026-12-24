---
paths:
  - "frontend/src/lib/cheers/**"
  - "frontend/src/lib/*/cheers.ts"
  - "frontend/src/lib/*/scores.json"
  - "frontend/static/audio/cheers/**"
  - "tools/cheers/**"
  - "tools/scores/**"
---

# The words over the table

- After a great play one of Ignitro's words bursts over the table and a voice says it: level 1 Spicy or Hot, level 2 Fire or Fireball, level 3 Exhaust or Inferno (`lib/cheers/words.ts`).
  They are the brand's, so they are written and said in English in every language, and they don't go in `messages.ts`.
- **Each game scores its own moves, from 0 to 3**, in `lib/<game>/cheers.ts` (`GameCheers`, `lib/cheers/grade.ts`); 0 shows nothing. How it scores them is up to the game.
  The game's page hands it to `TableShell` (`cheers`), so a table loads only its own.
  Only games whose rules say what each play is worth have the file: the others have no words.
- **They have to stay rare:** about 10% of the plays reach level 1, 5% level 2 and 1% level 3.
  The games so far do it with `byPercentile` (`lib/cheers/percentile.ts`): the points of a play against the game's own table of the bots' plays, `lib/<game>/scores.json`.
  `tools/scores/measure.py` writes it from `tools/scores/<game>.py`, which works out the same points as the game's `cheers.ts`: change both together and measure again (`cd backend && uv run python ../tools/scores/measure.py <game>`).
- Only plays of this device's seats and their partners count, never a rival's or, for who only watches, anyone's.
  After a word, only a higher level gets another for 45 s (`REST_MS`).
- `CheerLayer.svelte` watches the beats; `cheer.svelte.ts` holds the word on screen and its rest; `CheerBurst.svelte` draws it (`burst.ts`: where the letters and the sparks go).
  It takes no clicks, is hidden from screen readers, follows the animations' speed down to a time that can be read, and only fades with reduced motion.
- **The voice** is `static/audio/cheers/<word>.ogg`, at the effects' volume, fetched when it is first said.
  `tools/cheers/voice.py` records it (the model and its licence are in its docstring and in `static/audio/LICENSES.md`): run it again after changing a word.
