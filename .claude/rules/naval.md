---
paths:
  - "backend/app/naval/**"
  - "backend/app/games/naval/**"
  - "backend/app/routers/naval.py"
  - "backend/tests/naval/**"
  - "backend/tests/test_naval_api.py"
  - "docs/api/naval.md"
  - "frontend/src/lib/naval/**"
  - "frontend/src/routes/naval/**"
  - "docs/rulebook-naval-battle.md"
---

# Naval battle

Rules: `docs/rulebook-naval-battle.md` (N1-N6). There is no official rulebook: it follows the boxed game and the paper one, and cites its sources.

- 2 players, on a 3D table (`stage.md`); two people can share a device. Options: `firing` (uno, hit again, salvo), `fleet` (classic, notebook), `touching`, `assisted`. Offline too. No browser bots or lab.

## Backend

- **A ship afloat goes only in its owner's view** (N5.5). A rival or a spectator gets the sunk ones, and both fleets once it is over.
- A bot gets a `Chart`, what a player knows of the rival's sea, and nothing else.
- Both place at once: until then, `to_act` is the viewer while their ships aren't down.

## Frontend

- `show.ts` (`SeaShow`) is what the table asks of `scene.ts` (3D) or `FlatSeas.svelte`.
- `board.ts` places a fleet. It is kept equal to the engine by `fleets.json` and `tests/naval/test_shared.py`.
- Drag to place and tap to turn; aim, and then fire. Everything has a key.
