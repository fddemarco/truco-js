# Experiments

Two inputs that are still being tried, and the tools that run offline: they write to the database, record games for the tests, or train bots.

## Voice calls and camera signals

Two opt-in inputs of truco, off by default, in **Settings > Controles**, where the `voiceAndCamera` flag is on ([android.md](android.md)).
They run in your browser and only the recognised move is sent, like a tap: no audio, image or transcript is sent or logged.
Both need a permission that browsers give only on `localhost` or HTTPS.

- **Voice:** a hold-to-talk button that listens only for the calls legal right now. Folding and no quiero ask for a tap to confirm.
- **Camera:** a button at the table that starts off in every game. Once on, it reads whenever a signal can be made: the whole game in interactive mode, your turn in strict mode. It reads nothing while you hold the microphone button.

### Voice calls

- **Engine:** [Vosk](https://alphacephei.com/vosk/) in WASM (`vosk-browser`), in a worker, with the small Spanish model `vosk-model-small-es-0.42`.
- **Grammar mode:** the recognizer gets only the phrases of the legal moves, and answers one of them or nothing.
- **What you can say:** every call and its answers, son buenas, fold, team fold, and a number (0 to 33) for a tally. Not cards or signals. The phrases, with the spellings a small model may produce, are in `frontend/src/lib/voice/calls.ts`.
- **The model** is about 40 MB. Vercel's build fetches it; locally, run `cd frontend && pnpm vosk-model` once (`--from x.zip` repacks one you already have). The browser keeps it after the first load.
- **The microphone** opens the first time you press the button, and closes when you leave the table. It is listened to only while the button is held.

### Camera signals

- **Engine:** MediaPipe Face Landmarker (`@mediapipe/tasks-vision`). Its model (about 3.7 MB) comes from Google's storage. It reads 15 frames a second at most, in a worker where the browser can.
- **What it reads:** the face's blendshapes and landmarks, and two small crops (mouth and nose) that never leave the page.
- **Detectors** (`detectors.ts`): the table uses `resting`, which measures every signal from your own resting face, kept from turn to turn, and lets a signal outlive a reading or two that miss it. `geometry`, the one before, did it only for the wrinkled nose and the bitten lip, which no blendshape tells. `blendshapes` is the first try.
- **Easier gestures:** Un three and Good envido can each be asked with an easier face. The table still shows the official signal.
- **Guided test:** **Medir la cámara** in `/dev`, under the flag. In a bit over a minute it asks for each signal three times and then for talking, and says how many the table's detector and the one before read right, mixed up and made up.
  It keeps only numbers, and only until it is closed, unless you save them to a file. Opened there again, a file measures a later version on the same faces ([why](adr/2026-12-27-face-measurements-stay-on-the-device.md)).

## Offline tools

- **Golden games** (`experiments/golden_games.py`, `golden_card_games.py`): seeded games of the Python engines of truco, escoba and chinchón, which the TypeScript sims must replay exactly.
- **Golden tables** (`experiments/golden_<game>_tables.py`): whole tables of the games with an engine in TypeScript, request by request, which it must answer exactly as Python did.
  `make golden`.
- **Fuzzing truco** (`tools/bombadil/`): [Bombadil](https://antithesishq.github.io/bombadil/1-introduction.html) plays the offline truco of the real build at random (moves, double taps, drags, keys, reloads, resizes), and after each step checks what must always hold.
  `make fuzz` plays 15 tables, three at once: 1 v 1, 2 v 2 and 3 v 3, each in the five versions of truco. `make fuzz TABLES=120` plays each of those with every mix of the other settings (solo full tables, the whole team, to 15 or 30, the speed), and `FROM=15` goes on from there.
  From `FROM=120` on they are the same tables in the interactive mode.
  Chromium has to be installed, or its path in `CHROME`.
  `truco.spec.ts` has the properties: the screen against the engine's log, and the log against `referee.ts`, a second referee written from the rulebook and `docs/truco-variants.md`.
  - It says each different thing once, with its trace: `tools/bombadil/node_modules/.bin/bombadil browser inspect <trace>` shows every state with its screenshot.
  - A finding is a lead, not a bug: the property may be wrong. Read the states before it, and the code.
  - Runs are random and the deals aren't seeded, so replaying a trace (`--reproduce`) often goes another way. That is why it isn't in CI. A bug it finds gets an ordinary test.
  - `cd tools/bombadil && pnpm referee` holds the referee against a thousand random matches of the engine, in every size, version and mode, without a browser, and against mistakes planted in their logs. Run it after changing the engine of truco or the referee.
- **Truco's bot lab** (`frontend/src/lib/bots/lab/`): evaluates, tunes and trains the bots, rates them with Elo and keeps a notebook.
  `cd frontend && pnpm lab status` says the next step, the `bot-lab` skill drives the loop, and the comment on top of `cli.ts` lists every command.
- **Playing a bot by hand:** you or an agent against any bot in strict pica-pica, one move per command, seeing only what a player sees.
  `pnpm lab human new g3`, `pnpm lab human move g3 envido`, and `pnpm lab human review g3` for both hands and the champion's pick at each decision.
- **The card games' lab** (`frontend/src/lib/lab/`): the same for escoba and chinchón.
  `pnpm games-lab escoba eval heur --vs hard`, `pnpm games-lab chinchon elo`.
- **The sims' speed:** `pnpm lab:bench`.

Both labs run on `frontend/packages/lab`, which knows no game ([its README](../frontend/packages/lab/README.md)).
