# Experiments

Work that isn't part of the game yet. Some experiments are browser pages, and some are offline tools that write to the database or train bots.

## Browser pages (`/lab`)

These pages aren't linked from the menus, so type the URL: `/lab` locally (http://localhost:5173/lab) or on a deployment (`https://<domain>/lab`). They run entirely in your browser and **call no API**: neither the audio nor the camera leaves the device. That is why they don't appear in `/api/docs`. At the table, cantos and señas still go through the buttons, keys and seña wheel, which call `POST /api/games/{id}/act` and `/sena` ([api.md](api.md)).

### Voice cantos: `/lab/voz`

Hold the button (or the space bar) and say a canto. The page shows what the recognizer heard, the move it matched and the latency.

- **Engine:** [Vosk](https://alphacephei.com/vosk/) compiled to WASM (`vosk-browser`), running in a worker, with the small Spanish model `vosk-model-small-es-0.42`.
- **Grammar mode:** the recognizer only gets the phrases of the moves that are legal in the situation you pick (opening a mano, answering truco, answering envido, declaring a tanto, or everything). It can only answer with one of those phrases or "nothing recognised". *Free* mode transcribes anything, which shows how the model spells each word.
- **What you can say:** truco, (quiero) retruco, (quiero) vale cuatro, envido, real envido, falta envido, quiero, no quiero, son buenas, me voy al mazo, nos vamos al mazo, and a number (0–33) to declare a tanto. Each phrase has a few spellings a small model may produce ("en vido", "embido"). Cards and señas aren't spoken. The phrases live in `frontend/src/lib/voice/cantos.ts`.
- **Model:** about 40 MB, fetched by `pnpm vosk-model` into `frontend/static/models/` (gitignored). The Vercel build runs it, so deployments have it. Locally, run `cd frontend && pnpm vosk-model` once (`--from x.zip` repacks a zip you already downloaded). The browser keeps the model in IndexedDB after its first load.
- **Needs** microphone permission, which browsers grant only on `localhost` or HTTPS.

### Camera señas: `/lab/senas`

Make the señas with your face and watch whether they are recognised.

- **Engine:** MediaPipe Face Landmarker (`@mediapipe/tasks-vision`). The WASM runtime is bundled, and the model (about 3.7 MB) comes from Google's model storage. It tries the GPU first and falls back to the CPU.
- **What it reads:** per frame, the 52 blendshapes, the 478 face landmarks, and two small crops (the mouth, 32x16 colour, and the nose bridge, 24x24 grey) (`frontend/src/lib/senas/features.ts`).
- **Detectors** (`detectors.ts`, picked on the page): `blendshapes` (v0: a few blendshapes per seña), `geometry` (v1: for the nose wrinkle and the lip bite, which no blendshape captures, landmark distances and crop cues such as teeth showing, lower-lip red and nose creases, each measured from your neutral face), and `learned` (a small classifier trained on your own recording). The page shows a live bar per seña, and a seña counts once it is held for a moment (`SenaTracker`). The duration is reported, like the timed señas of the interactive mode.
- **Easier camera gestures:** Un tres (bite the lower lip) and Buen envido (wrinkle the nose) can each be read from an easier face instead (frown, puff the cheeks, press the lips, close both eyes). This is only how you ask the camera: the table still shows the official seña on your avatar.
- **Recording a session** ("Grabar sesión", about 3 minutes): every gesture twice after a neutral face, then smiling, talking, turning the head, blinking and nodding. It calibrates every detector (kept in this browser, `localStorage`) and measures them on it: hits, señas read instead, false alarms per minute, delay and AUC. "Descargar grabación" saves the trace (`.senas.json.gz`: landmarks and the small crops, never the video), and "Cargar grabación" loads one back. A mirror toggle flips left and right for cameras that mirror.
- **Your avatar** (from your profile) makes the seña you hold.
- **Needs** camera permission (on `localhost` or HTTPS).

## Offline tools

| Tool | What it does | How |
|---|---|---|
| Hand strength tables (`experiments/win_rates.py`) | Win rates by tanto and by truco hand for pica-pica (exact) and redonda (Monte Carlo), written to the `win_rate` table that `GET /api/analytics/win-rates` and the tutorial read | `make win-rates` (about 10 minutes; `ARGS="--format redonda --policy random"`; `DATABASE_URL=<pooled URL> make win-rates` for the deployed database) |
| Golden games (`experiments/golden_games.py`) | Seeded games from the Python engine that the bots' TypeScript simulator must replay exactly | `make golden` |
| Bot lab (`frontend/src/lib/bots/lab/`) | Evaluates, tunes and trains the client-side bots (heuristics, search, RL, MCCFR), rates them with Elo, and keeps a notebook of hypotheses and results | `cd frontend && pnpm lab status`, then the command it suggests. The `bot-lab` skill drives the loop, and `frontend/CLAUDE.md` describes every command |
| Seña detectors (`frontend/src/lib/senas/lab/cli.ts`) | Replays recorded `/lab/senas` traces through every detector and reports hits, false alarms, delay and AUC per gesture, logging each run with its hypothesis to `src/lib/senas/notebook/experiments.md` | `cd frontend && pnpm senas eval <traces or dir> --hypothesis "..."` (`pnpm senas info <trace>` summarises a trace) |
| Simulator speed | Throughput of the bots' TypeScript simulator | `cd frontend && pnpm lab:bench` |
