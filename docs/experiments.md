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
- **How it reads a seña:** each seña is a combination of face blendshapes (`frontend/src/lib/senas/face.ts`). The page shows a live bar per seña, and a seña counts once it is held for a moment (`SenaTracker`). The duration is reported, like the timed señas of the interactive mode.
- **Calibration:** record your neutral face and each seña, and thresholds move halfway to your own. Calibration is kept in this browser (`localStorage`). A mirror toggle flips left and right for cameras that mirror.
- **Your avatar** (from your profile) makes the seña you hold.
- `sena_05` (biting the lower lip) is off by default, because MediaPipe has no blendshape for it.
- **Needs** camera permission (on `localhost` or HTTPS).

## Offline tools

| Tool | What it does | How |
|---|---|---|
| Hand strength tables (`experiments/win_rates.py`) | Win rates by tanto and by truco hand for pica-pica (exact) and redonda (Monte Carlo), written to the `win_rate` table that `GET /api/analytics/win-rates` and the tutorial read | `make win-rates` (about 10 minutes; `ARGS="--format redonda --policy random"`; `DATABASE_URL=<pooled URL> make win-rates` for the deployed database) |
| Golden games (`experiments/golden_games.py`) | Seeded games from the Python engine that the bots' TypeScript simulator must replay exactly | `make golden` |
| Bot lab (`frontend/src/lib/bots/lab/`) | Evaluates, tunes and trains the client-side bots (heuristics, search, RL, MCCFR), rates them with Elo, and keeps a notebook of hypotheses and results | `cd frontend && pnpm lab status`, then the command it suggests. The `bot-lab` skill drives the loop, and `frontend/CLAUDE.md` describes every command |
| Simulator speed | Throughput of the bots' TypeScript simulator | `cd frontend && pnpm lab:bench` |
