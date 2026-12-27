---
paths:
  - "frontend/src/lib/voice/**"
  - "frontend/src/lib/senas/**"
  - "frontend/src/lib/inputs.ts"
  - "frontend/src/lib/components/{TableInputs,VoiceCameraSettings}.svelte"
---

# Voice cantos and camera señas

What they do, their models and what they read: `docs/experiments.md`.

- Truco only, behind `flags.voiceAndCamera`, and then opt-in in Ajustes > Controles. They are tried in a game: there are no pages for them.
- **Nothing leaves the browser but the recognised move,** sent like a tap: never audio, images or transcripts.
- `inputs.ts` decides, without a DOM: which cantos are legal now, what was heard, when the camera is wanted. `TableInputs.svelte` runs it.
- The camera starts off in every game, even once opted in.
- The libraries are heavy: import them only when they are used. The service worker leaves them out of the offline copy until then (`onDemand` in `lib/precache.ts`).
- The face model runs in a module worker (`face.worker.ts`) where the browser can, so the page only grabs frames, 15 a second at most.
- `senas/waiting.ts` and `timing.ts` are about the señas seen at the table, not about the camera: `docs/table-design.md`, Señas.
