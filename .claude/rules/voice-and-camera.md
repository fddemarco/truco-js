---
paths:
  - "frontend/src/lib/voice/**"
  - "frontend/src/lib/senas/**"
  - "frontend/src/lib/inputs.ts"
  - "frontend/src/routes/lab/**"
---

# Voice cantos and camera señas

## Frontend

- `frontend/src/lib/voice/`: voice cantos experiment: cantos.ts (pure: spellings per move, NUMBER_WORDS for the tanto, grammarFor (legal phrases + "[unk]"), matchCanto (closest legal move by phonetic similarity, null below MIN_SCORE or on a tie), CONFIRM_KINDS), vosk.ts (PushToTalk: model load, mic at 16 kHz where the browser allows (the model's rate) in ~64 ms chunks, one recognizer per press)
  The library is loaded from its own file (`?url`), so the service worker leaves it out of the offline copy until it is used, like the camera's (`onDemand` in `lib/precache.ts`)
- `frontend/src/lib/senas/`: camera señas experiment: face.ts (Blendshapes, mirror, SenaTracker: held HOLD_MS to count, reports the duration), features.ts (FaceFrame: blendshapes, 478 landmarks, mouth crop 32x16 RGB and nose crop 24x24 grey;
  `g.*` landmark measures in a face frame (eye line, inter-ocular unit), `p.*` crop measures: teeth, lower-lip red, nose creases), gestures.ts (GESTURES: the official señas + ALTERNATIVES (ceno, cachetes, labios_apretados, ojos_cerrados), Binding seña -> gesture), detectors.ts (blendshapes v0, geometry v1 (spreads from a rolling neutral face);
  Pipeline: features, rolling baseline, smoothing, strongest, tracker), synthetic.ts (synthetic frames for tests), frames.ts (FramePacer: at most DEFAULT_FPS = 15 frames a second;
  Cropper: both crops in one canvas, one read back; readFrame: the model on one image), face.worker.ts (the model in a module worker: MediaPipe's ES module loader, `worker.format: "es"` in vite.config.ts), landmarker.ts (FaceCamera: MediaPipe WASM bundled, model from Google's storage, GPU then CPU, in the worker where the browser can and on the page otherwise, frames on requestVideoFrameCallback, `maxFps`, `runsIn`;
  import it lazily)
- `frontend/src/lib/inputs.ts`: voice and camera at the table, pure: voiceLegal (cantos legal now), actionForHeard, cameraWanted (switched on at this table, señas in the game, the player's turn or the whole game), senaMove (strict: the turn's seña move;
  interactive: a timed seña). TableInputs.svelte runs them: hold-to-talk mic (Vosk model fetched once voice is on, mic only while held, mazo/no quiero confirmed), camera button that starts off in every game (preview while reading, off 2 s after the turn ends);
  only the move is sent, never audio, images or transcripts
- `frontend/src/routes/lab/`: experiments, not linked from the menus (their voice and camera input are in the game as opt-in TableInputs): lab/voz (voice cantos: hold to talk, Vosk WASM in grammar mode limited to the legal phrases of a chosen situation, what it heard, the match and the latency) and lab/senas (camera señas: MediaPipe Face Landmarker blendshapes + landmarks + mouth/nose crops, a detector picker (blendshapes v0, geometry v1), smoothing, an easier camera gesture per hard seña (input only: the table still shows the official seña), live bars per seña, the profile's avatar making the seña held)
