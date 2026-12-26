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

- When a game ends, the avatar of its best player takes the whole window for about five seconds, like the winning screen of a fighting game, and then come the results.
  One scene per avatar (`lib/victory/scenes/<character>.ts`), always the same moves, and it says one of its words, picked at random.
- **Nothing is written on the screen,** not even the word: no name, no "MVP", no caption, no letters in the drawings, and the skip button is an icon. The word is only heard, in English in every language, so it doesn't go in `messages.ts`.
  Faces hold expressions; mouths don't move with the voice.
- **Who it is, each game says** in `lib/<game>/mvp.ts` (`GameMvp`, `lib/victory/mvp.ts`): the seats that deserve it, several when nothing tells them apart (one gets it), none on a tie.
  A game without the file has no scene, and neither has one given up or left.
  The pick and the word come from the game's id, so every device at the table sees the same.
- `TableSession.finale` holds it: set as the game ends on screen (never for a game that was over on arrival), and the session is `busy` until `endFinale()`, which is what makes the results wait. `TableShell` draws it, after a great play's word if one is on the table.
- It must never get in the way: a tap or a key skips it, without a connection it gives way at once, with reduced motion it is one still picture, and the player switches it off in the settings (`profile.victories`).
- **A scene is a function of time,** `pose(t, view)`, so any instant can be looked at alone. `<character>.json` beside it has its words and its `cues` in seconds; `tools/victory` reads the same file for the sounds, so record them again after moving a cue.
  `puppet.ts` poses the body all the avatars share, `rig.ts` has the easings and the arms, `stage.ts` fetches the drawing and writes the poses.
- **The drawings** are `static/victory/<character>.svg`, from `uv run tools/art/victory.py [character...]`: head and clothes cut from the portrait's base (`assets/bases/`), loose arms, and what is around in `tools/art/victories/<character>.py`. Never edit the SVGs by hand. Flat inks with a black line.
- **The sounds** are in `static/audio/victory/`, from `uv run tools/victory/sounds.py <model folder> [character...] [--only tune|voice]`: `<character>.ogg` (its tune and noises, `tunes.py`) and `<character>-<word>.ogg` (`voices.py`).
- **To add a word:** a line in the scene's JSON and `--only voice` for that character.
- Look at them all at `/lab/victorias`, a button per word and frame by frame. Check a scene at 1280×720 and on a phone (412×915): what is at the sides falls outside a tall window.
