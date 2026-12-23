---
paths:
  - "backend/app/burako/**"
  - "backend/app/games/burako/**"
  - "backend/app/routers/burako.py"
  - "backend/tests/burako/**"
  - "backend/tests/test_burako_api.py"
  - "docs/api/burako.md"
  - "frontend/src/lib/burako/**"
  - "frontend/src/routes/burako/**"
  - "docs/reglamento-burako.md"
---

# Burako

- Rules: `docs/reglamento-burako.md` (U1-U11), from the Juegos Bonaerenses' reglamento, Pagat and Ruibal's sheet, citing each; the player's copies are `frontend/src/lib/burako/rules/es.md` and `en.md` (the same numbers without the U).
  Where tables differ the app plays: one comodín per juego, the pozo taken whole with no condition, no minimum to lay down, closing with or without a final throw.
- Formats parejas (11 tiles) and mano a mano (12); target 3000, 2000 or 1500; `assisted` (hints); offline like truco.
- No browser bots, lab or Modo Fiesta.

## Backend

- `backend/app/burako/` (no web or DB imports): tiles.py (Tile, the 106, what each is worth; a comodín is number 0 of the colour `comodin`), melds.py (`arrange`: what some tiles make, in the order they lie; `extended`, `takes`), game.py (Hand: phases robar / jugar / terminada, the pozo, the muertos, closing, the count, `known`: the tiles everyone saw a player take; Partida: hands to the target), bots.py (facil / normal / dificil, `choose`; dificil deals the hidden tiles WORLDS times and plays each choice out).
- A two in its place isn't a comodín (U5.4), so `arrange` tries that first.
- Bots take a pozo of one tile only if something goes down with it: otherwise two of them pass the same tile for ever.
- `backend/app/games/burako/`: session.py (BurakoSession: SHOW_MS and SHOW_END_MS are the frontend's beats, keep them equal), schemas.py, entry.py. Routes in `backend/app/routers/burako.py`.

## Frontend

- `frontend/src/lib/burako/rules.ts` is the engine's `arrange` again, for the table to say what a selection does and for the lessons' answers. Change both, and the list of juegos in `rules.test.ts` and `backend/tests/burako/test_game.py`.
- BurakoTable.svelte (the felt turns from rows to columns by a container query; four buttons in fixed places; the rack), plan.svelte.ts (Plan: the tiles picked, by key since every tile is there twice, and where they would go), Side.svelte + Meld.svelte, HandPanel.svelte (the count between hands).
- layout.ts sizes the tiles so that all fit: `rack` (the hand's rows), `fit` (a side's juegos and the pozo).
- art.ts draws a tile as an SVG string: the table, the matchbox (label.ts) and `static/burako/*.svg` use it. After changing it, write those three files again from `tileArt`.
- course.ts (three levels) and guide.ts are for someone who has never played: keep their sentences short, and their answers worked out by rules.ts.
