---
paths:
  - "frontend/src/lib/victory/**"
  - "frontend/src/lib/*/mvp.ts"
  - "frontend/static/victory/**"
  - "frontend/static/audio/victory/**"
  - "frontend/src/routes/lab/victorias/**"
  - "tools/art/victory.py"
  - "tools/art/victories/**"
  - "tools/victory/**"
---

# The MVP's victory scenes

- When a game ends, the avatar of its best player takes the whole window for five seconds, like the winning screen of a fighting game, and then come the results.
  One scene per avatar (`lib/victory/scenes/<character>.ts`), always the same, and it says one of its words, picked at random.
- **Nothing is written on the screen,** not even the word: no name, no "MVP", no caption, no letters in the drawings, and the skip button is an icon. The word is only heard, in English in every language, so it doesn't go in `messages.ts`.
- **The place, the avatar, its pose, its word.** The avatar comes up with one expression that never changes, and takes a simple pose as it comes, in one slow movement without a bounce or a stop (`come` and `taken` in `build.ts`), and holds it: the head leans or nods, the figure tilts, the elbows go out a little (`Body` in `puppet.ts`; a test checks that it is smooth and held).
  **No hands and nothing held:** the arms hang, and the window's edge cuts them before the wrists. Hands, gloves and gestures were tried, and looked bad.
- **Each scene is put together part by part,** on the beats of `beat.json`: four for what is around, one for the avatar and the last for a touch around it (the city's lights, the confetti). And then the word. `build.ts` has the ways in which a part comes, and each beat has its sound.
- **Who it is, each game says** in `lib/<game>/mvp.ts` (`GameMvp`, `lib/victory/mvp.ts`): the seats that deserve it, several when nothing tells them apart (one gets it), none on a tie.
  A game without the file has no scene, and neither has one given up or left.
  The pick and the word come from the game's id, so every device at the table sees the same.
- `TableSession.finale` holds it: set as the game ends on screen (never for a game that was over on arrival), and the session is `busy` until `endFinale()`, which is what makes the results wait. `TableShell` draws it, after a great play's word if one is on the table.
- It must never get in the way: a tap or a key skips it, without a connection it gives way at once, with reduced motion it is one still picture, and the player switches it off in the settings (`profile.victories`).
- **A scene is a function of time,** so any instant can be looked at alone: `body` is its expression and its pose, and `around(t, view)` what moves behind. Its words are in `<character>.json` beside it.
  `beat.json` has how long a scene is, its beats and when its word is said, the same for all; `tools/victory` reads it for the tunes, so make them again after changing it.
  `types.ts` brings the avatar in and has it pose, `Victory.svelte` cuts in and out, `puppet.ts` poses the body all the avatars share, `rig.ts` has the easings, `stage.ts` fetches the drawing and writes the poses.
- **The drawings** are `static/victory/<character>.svg`, from `uv run tools/art/victory.py [character...]`: head and clothes cut from the portrait's base (`assets/bases/`), loose arms, and what is around in `tools/art/victories/<character>.py`. Never edit the SVGs by hand. Flat inks with a black line.
- **The sounds** are in `static/audio/victory/`, by `tools/victory/sounds.py`: `tunes [character...]` makes `<character>.ogg` (its music and noises, `tunes.py`), and `voices <folder>` imports `<character>-<word>.ogg` from takes recorded with a voice model outside (the prompts and the file names: `docs/art-prompts.md`, Part 7).
  A word without its file is not heard, and the scene plays the same.
  Leave the voices as the model says them: shifting the pitch, stretching them, a rough resampling or a limiter makes them sound broken.
- **To add a word:** a line in the scene's JSON, its prompt in Part 7, and its take.
- Look at them all at `/lab/victorias`, a button per word and frame by frame. Check a scene at 1280×720 and on a phone (412×915): what is at the sides falls outside a tall window.
