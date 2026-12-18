# Experiments

Work that isn't part of the game yet. Some experiments are browser pages, and some are offline tools that write to the database or train bots.

## Browser pages (`/lab`)

These pages aren't linked from the menus, so type the URL: `/lab` locally (http://localhost:5173/lab) or on a deployment (`https://<domain>/lab`). They run entirely in your browser and **call no API**: neither the audio nor the camera leaves the device. That is why they don't appear in `/api/docs`. Both are also in real games as opt-in inputs, off by default: **Ajustes > Voz y cámara** (also a tab of the in-game settings). Voice puts a hold-to-talk microphone button at the table that listens only for the cantos legal right now; irse al mazo and no quiero ask for a tap to confirm. The camera adds a camera button at the table that starts off in every game, even when opted in; once pressed it reads señas during your turn only (it turns off between turns) or the whole game, as the setting says, with the geometry detector (v1) and the easier gestures chosen there. In both cases only the recognised move is sent, through the same calls as a tap: `POST /api/games/{id}/act` for a canto or a strict seña, `/sena` for an interactive one ([api.md](api.md)). No audio, image or transcript is sent or logged.

### Voice cantos: `/lab/voz`

Hold the button (or the space bar) and say a canto. The page shows what the recognizer heard, the move it matched and the latency.

- **Engine:** [Vosk](https://alphacephei.com/vosk/) compiled to WASM (`vosk-browser`), running in a worker, with the small Spanish model `vosk-model-small-es-0.42`. The microphone is read at 16 kHz, the model's rate, where the browser allows it (where it can't, it keeps the device's rate), so the recognizer gets a third of the samples, in chunks of about 64 ms.
- **Grammar mode:** the recognizer only gets the phrases of the moves that are legal in the situation you pick (opening a mano, answering truco, answering envido, declaring a tanto, or everything). It can only answer with one of those phrases or "nothing recognised". *Free* mode transcribes anything, which shows how the model spells each word.
- **What you can say:** truco, (quiero) retruco, (quiero) vale cuatro, envido, real envido, falta envido, quiero, no quiero, son buenas, me voy al mazo, nos vamos al mazo, and a number (0–33) to declare a tanto. Each phrase has a few spellings a small model may produce ("en vido", "embido"). Cards and señas aren't spoken. The phrases live in `frontend/src/lib/voice/cantos.ts`.
- **Model:** about 40 MB, fetched by `pnpm vosk-model` into `frontend/static/models/` (gitignored). The Vercel build runs it, so deployments have it. Locally, run `cd frontend && pnpm vosk-model` once (`--from x.zip` repacks a zip you already downloaded). The browser keeps the model in IndexedDB after its first load.
- **Needs** microphone permission, which browsers grant only on `localhost` or HTTPS.

### Camera señas: `/lab/senas`

Make the señas with your face and watch whether they are recognised.

- **Engine:** MediaPipe Face Landmarker (`@mediapipe/tasks-vision`). The WASM runtime is bundled, and the model (about 3.7 MB) comes from Google's model storage. It tries the GPU first and falls back to the CPU. It reads at most 15 frames a second (a seña held a quarter of a second still spans four), and where the browser can it runs the model in a module worker (`face.worker.ts`), so the page only grabs frames: in headless Chromium the page's main thread went from fully busy to about 7% busy.
- **What it reads:** per frame, the 52 blendshapes, the 478 face landmarks, and two small crops (the mouth, 32x16 colour, and the nose bridge, 24x24 grey) that never leave the page (`frontend/src/lib/senas/features.ts`).
- **Detectors** (`detectors.ts`, picked on the page): `blendshapes` (v0: a few blendshapes per seña, fixed thresholds) and `geometry` (v1: for the nose wrinkle and the lip bite, which no blendshape captures, landmark distances and crop cues such as teeth showing, lower-lip red and nose creases, each measured from your neutral face over the last few seconds). A smoothing slider steadies the bars. The page shows a live bar per seña, and a seña counts once it is held for a moment (`SenaTracker`). The duration is reported, like the timed señas of the interactive mode.
- **Easier camera gestures:** Un tres (bite the lower lip) and Buen envido (wrinkle the nose) can each be read from an easier face instead (frown, puff the cheeks, press the lips, close both eyes). This is only how you ask the camera: the table still shows the official seña on your avatar. A mirror toggle flips left and right for cameras that mirror.
- **Your avatar** (from your profile) makes the seña you hold.
- **Needs** camera permission (on `localhost` or HTTPS).

## Offline tools

| Tool | What it does | How |
|---|---|---|
| Hand strength tables (`experiments/win_rates.py`) | Win rates by tanto and by truco hand for pica-pica (exact) and redonda (Monte Carlo), written to the `win_rate` table that `GET /api/analytics/win-rates` and the tutorial read | `make win-rates` (about 10 minutes; `ARGS="--format redonda --policy random"`; `DATABASE_URL=<pooled URL> make win-rates` for the deployed database) |
| Golden games (`experiments/golden_games.py`) | Seeded games from the Python engine that the bots' TypeScript simulator must replay exactly | `make golden` |
| Party views (`experiments/party_views.py`) | Table views of Modo Fiesta games, a few per modifier plus two reveals at once, that the frontend's table tests draw | `make party-views` |
| Bot lab (`frontend/src/lib/bots/lab/`, on the game-agnostic `frontend/packages/lab`) | Evaluates, tunes and trains the client-side bots (heuristics, search, RL, MCCFR), rates them with Elo, and keeps a notebook of hypotheses and results. Evaluation, tuning and Elo work for any game with an adapter ([its README](../frontend/packages/lab/README.md)) | `cd frontend && pnpm lab status`, then the command it suggests. The `bot-lab` skill drives the loop, and `frontend/CLAUDE.md` describes every command |
| Simulator speed | Throughput of the bots' TypeScript simulator | `cd frontend && pnpm lab:bench` |
