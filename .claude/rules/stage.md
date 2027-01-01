---
paths:
  - "frontend/src/lib/stage/**"
  - "frontend/src/lib/*/scene.ts"
  - "frontend/src/lib/*/models.ts"
---

# 3D tables

`frontend/src/lib/stage/` is three.js, pinned, with no game in it (ADR 0016). A game's `scene.ts` extends its `Table3D`.
How a 3D table looks and moves: `docs/table-design.md`, 3D tables.

- **Import a scene only with `await import()`:** three.js must not reach the pages that don't use it.
- **A scene draws what the rules decided, and decides nothing.** What the table asks of it is an interface in the game's `show.ts`.
- **There is always a flat table too,** behind the same interface: for browsers without WebGL, and for the tests.
- A scene says what must be in sight (`Shot`), and the stage fits it in the room `insets` leaves. It draws only while something moves.
- **No lights, no shadow map, no lit material of three.js:** they are too slow on a phone. Everything is made of `standard()` (a `Surface`, `light.ts`), and its shadow is a `contact` the scene moves with it.
- Textures and shapes are made in code (`surfaces.ts`); dispose of them (`disposeAll`).

## Dice (`stage/dice/`, ADR 0017)

- The server rolls. A throw is one of those recorded with a physics engine in `throws.json`, chosen by the event's `seed`, and each die is turned inside its path to land on the server's number (`swapFaces`).
- After changing the die, the felt or the cup, record them again: `cd frontend && pnpm bake-throws`.
- `toss.ts` says how long a throw takes. Nothing on the page tells the result before that.
