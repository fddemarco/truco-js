---
paths:
  - "frontend/src/lib/stage/**"
  - "frontend/src/lib/*/scene.ts"
  - "frontend/src/lib/*/models.ts"
---

# 3D tables

- **3D tables** (ADR 0016): three.js, pinned, behind `frontend/src/lib/stage/` (stage.ts: renderer, lamp, shots, clock;
  room.ts: the bar and its things; surfaces.ts: materials and shapes made in code;
  table.ts: `Table3D`, which a game's `scene.ts` extends; StageCanvas.svelte).
  Import a scene only with `await import()`. A scene draws what the rules decided and decides nothing;
  there is always a flat table too. The look's rules are in `docs/table-design.md`, 3D tables.

## Frontend

- `frontend/src/lib/stage/`: the 3D tables' stage, no game in it (ADR 0016, table-design's 3D tables): stage.ts (Stage: `cut` / `go` to a Shot, which it fits in the room `insets` leaves;
  `animate(seconds, step, maxDt)`; draws only while something moves;
  `steady` holds the camera), room.ts (the bar, the lamp, the things a tap plays with), surfaces.ts (painted textures, materials, `slab`, `turned`, `contact`, `disposeAll`), table.ts (Table3D: stage + room + a game's taps, and `grab` for what is dragged), StageCanvas.svelte (the canvas: loading, taps, dragging, turning the head), knock.ts (sounds made in code: `knock`, `chime`, `crunch`, `gulp`;
  at the profile's effects volume), ease.ts, webgl.ts (`hasWebGL`)
