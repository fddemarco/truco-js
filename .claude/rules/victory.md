---
paths:
  - "frontend/src/lib/victory/**"
  - "frontend/src/lib/*/mvp.ts"
  - "frontend/src/lib/dev/**"
  - "frontend/static/victory/**"
  - "frontend/static/audio/victory/**"
  - "tools/art/victory.py"
  - "tools/art/victories/**"
  - "tools/art/tiburon_3d.py"
  - "tools/victory/**"
---

# The MVP's victory scenes

- When a game ends, the avatar of its best player takes the whole window for five seconds, like the winning screen of a fighting game, and then come the results.
  One scene per avatar (`lib/victory/scenes/<character>.ts`), always the same, and it says one of its chosen words, picked at random.
- **Nothing is written on the screen,** not even the word: no name, no "MVP", no caption, no letters in the drawings, and the skip button is an icon. The word is only heard, in English in every language, so it doesn't go in `messages.ts`.
- **The place, the avatar, its pose, its word.** The avatar comes in with one expression that never changes, and takes a simple pose as it comes, in one slow movement without a bounce or a stop (`come` and `taken` in `build.ts`), and holds it: the head leans or nods, the face turns a little, the shoulders rise, the figure tilts (`Body` in `figure.ts`; a test checks that it is smooth and held).
  How it comes in is one of `ENTRANCES` (`build.ts`), and any of them works for any avatar: `fade`, in its place, unless its scene says `enters: "beneath"`, up from under the window. A new one is a function there, and the test tries it on every avatar.
- **The avatar is one drawing, and it is bent, never taken apart.** It is its whole portrait without the cards and the hands, made only of paths, and `bend` in `figure.ts` moves every point of it with one smooth function: the head goes whole, the body stays, and the neck is what is between.
  Don't cut it into parts to move one of them: a head set on a body drawn apart looked like two pieces stitched together. A test checks that a pose neither folds nor tears it; if it does, soften the pose or lengthen `neck` in `figures.py`.
- **No hands and nothing held:** the window's edge cuts the drawing above them. Hands, gloves and gestures were tried, and looked bad.
- **Each scene is put together part by part,** on the beats of `beat.json`: four for what is around, one for the avatar and the last for a touch around it (the city's lights, the confetti). And then the word. `build.ts` has the ways in which a part comes, and each beat has its sound.
- **Who it is, each game says** in `lib/<game>/mvp.ts` (`GameMvp`, `lib/victory/mvp.ts`): the seats that deserve it, several when nothing tells them apart (one gets it), none on a tie.
  A game without the file has no scene, and neither has one given up or left.
  The pick and the word come from the game's id, so every device at the table sees the same.
- `TableSession.finale` holds it: set as the game ends on screen (never for a game that was over on arrival), and the session is `busy` until `endFinale()`, which is what makes the results wait. `TableShell` draws it, after a great play's word if one is on the table.
- It must never get in the way: a tap or a key skips it, without a connection it gives way at once, with reduced motion it is one still picture, and the player switches it off in the settings (`profile.victories`).
- **`/dev` > Ver y escuchar** (`lib/dev/`, a popup) shows what the app has outside a game: these scenes, the words over the table (`lib/cheers/`), and every picture and sound in `static/`, by folder, from a list that `vite.config.ts` makes: a new file needs nothing.
- **`flags.victories`** switches it for the site and for the app (`/dev`): without it there are no scenes, and no setting for them. It is off: the scenes are experimental.
- **A scene is a function of time,** so any instant can be looked at alone: `body` is its pose (its expression is in the drawing), and `around(t, view)` what moves behind. Its words are in `<character>.json` beside it.
  `beat.json` has how long a scene is, its beats and when its word is said, the same for all; `tools/victory` reads it for the tunes, so make them again after changing it.
  `types.ts` brings the avatar in and has it pose, `Victory.svelte` cuts in and out, `figure.ts` bends the avatar, `rig.ts` has the easings, `stage.ts` fetches the drawing and writes the poses.
- **The drawings** are `static/victory/<character>.svg`, from `uv run tools/art/victory.py [character...]`: the avatar from its portrait (`assets/bases/` and its face; Tiburón's from `tools/art/tiburon.py`), with the clothes that the cards and the hands hid painted over them and one expression (`figures.py`; `figure.py` flattens it all into paths), and what is around in `<character>.py`, all in `tools/art/victories/`. Never edit the SVGs by hand. Flat inks with a black line.
- **The sounds** are in `static/audio/victory/`, by `tools/victory/sounds.py`: `tunes [character...]` makes `<character>.ogg` (its music and noises, `tunes.py`), and `voices <folder>` imports `<character>-<word>.ogg` from takes recorded with a voice model outside (the prompts and the file names: `docs/art-prompts.md`, Part 7).
  A game only plays the ones chosen in `/dev`, a tick for each (`voices` in `published.json`, `victoryVoices` in `lib/flags.ts`); an avatar without any has no voice, and its scene plays the same.
  Leave the voices as the model says them: shifting the pitch, stretching them, a rough resampling or a limiter makes them sound broken.
- **To add a word:** a line in the scene's JSON, its prompt in Part 7, and its take, with `"recorded": true` in the line once its file is there. Then it is ticked in `/dev`.
- Look at them all in `/dev` > Ver y escuchar (`lib/dev/Scenes.svelte`): with each word, frame by frame, with any entrance, and in the shape of a computer and of a phone. Check a scene in both: what is at the sides falls outside a tall window.
- **3D is only a try:** `tools/art/tiburon_3d.py` is Tiburón and his scene in Blender's Python, and nothing in the app uses it. His hair is what doesn't look right yet.
