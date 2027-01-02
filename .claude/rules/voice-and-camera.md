---
paths:
  - "frontend/src/lib/voice/**"
  - "frontend/src/lib/signals/**"
  - "frontend/src/lib/inputs.ts"
  - "frontend/src/lib/components/{TableInputs,VoiceCameraSettings}.svelte"
---

# Voice calls and camera signals

What they do, their models and what they read: `docs/experiments.md`.

- Truco only, behind `flags.voiceAndCamera`, and then opt-in in Settings > Controles. They are tried in a game: there are no pages for them, only the camera's guided test in `/dev`.
- **Nothing leaves the browser but the recognised move,** sent like a tap: never audio, images or transcripts.
- `inputs.ts` decides, without a DOM: which calls are legal now, what was heard, when the camera is wanted. `TableInputs.svelte` runs it.
- The camera starts off in every game, even once opted in.
- The guided test is `signals/trial.ts` (what is asked, the recording, the score) and `lib/dev/CameraTest.svelte`.
  A recording is numbers only, never an image, a crop or the landmarks, and never goes in the repository.
  Change how signals are read in a new detector, so the test can compare it with the one before; when it proves better, delete the older one.
- The libraries are heavy: import them only when they are used. The service worker leaves them out of the offline copy until then (`onDemand` in `lib/precache.ts`).
- The face model runs in a module worker (`face.worker.ts`) where the browser can, so the page only grabs frames, 15 a second at most.
- `signals/waiting.ts` and `timing.ts` are about the signals seen at the table, not about the camera: `docs/table-design.md`, Signals.
