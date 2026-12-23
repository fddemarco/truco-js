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
  - "docs/reglamento-batalla-naval.md"
---

# Batalla naval

- **Batalla naval** (`/naval`, 2 players): rules in `docs/reglamento-batalla-naval.md` (N1-N6;
  there is no official reglamento, so it follows the boxed and the paper game and cites its sources), engine in `backend/app/naval/` (board.py: the ships, the fleets, placing them;
  game.py: Partida: both place at once, then the shots; Chart: what a player knows of the rival's sea;
  bots.py: server bots facil / normal / dificil, which get a `Chart` and nothing else), at the table in `backend/app/games/naval/` with `POST /api/naval` and `POST /api/naval/{id}/play` (colocar, tirar).
  Ships afloat go only in their owner's view (N5.5). UI in `frontend/src/lib/naval/` (NavalSession, NavalTable;
  show.ts: `SeaShow`, which scene.ts draws in 3D and FlatSeas.svelte flat;
  board.ts: placing a fleet, on `fleets.json`, kept equal to Python by `tests/naval/test_shared.py`), its home at `/naval`, setup, lessons and rules like every game.
  Options: `tiros` (uno, repite, salva), `fleet` (clasica, cuaderno), `touching`, `assisted`.
  Offline like truco, two people on one device too. No browser bots, lab or Modo Fiesta.

## Backend

- `backend/app/games/naval/`: batalla naval at the table (imports no truco): session.py (NavalSession(TableGame): while placing, `to_act` is the viewer until their ships are down, then whoever is missing;
  the bots place at once and shoot from their Chart; `_seat_view` sends a rival or a spectator only the ships sunk, N5.5, and both fleets once it is over), schemas.py (NavalCreate, NavalPlay, NavalView extends TableView[NavalSeatView], NavalEventView with its ShotViews).
  Routes in routers/naval.py
- `backend/app/naval/`: batalla naval's rules (no web or DB imports; docs/reglamento-batalla-naval.md, cited as (N4.2)): board.py (cells, ShipKind, Fleet, Ship, `halo`, `spots`, `problem`: why a fleet can't be placed so, `draw_fleet`), game.py (Config: tiros, fleet, touching;
  Waters: one sea; Chart: what the rival knows of it; Partida: place, fire, `volley`), bots.py (NavalLevel facil / normal / dificil, `choose` from a Chart)

## Frontend

- `frontend/src/lib/naval/`: batalla naval, on a 3D table: session.svelte.ts (NavalSession extends TableSession: `place(ships)`, `fire(cells)`;
  a volley's beat lasts as long as its shots take to land), show.ts (SeaShow: what the table asks of whatever draws the two seas, what those ask back, and the times), scene.ts (three.js;
  only through `await import`) + models.ts (the ships, made in code, one mesh each), FlatSeas.svelte (without WebGL, and in the tests) on SeaChart.svelte (a sea drawn flat, also the lessons' and the end's) with ShipShape.svelte + hulls.ts, NavalTable.svelte (place by dragging, tap to turn;
  aim and then fire; every key: arrows, R, space, Enter, 1-9 for a ship), FleetRow.svelte (the ships left), EndPanel.svelte, board.ts (placing a fleet, `fleets.json` shared with the engine), sounds.ts, text.ts, setup.ts, course.ts + Figure.svelte, rules/
