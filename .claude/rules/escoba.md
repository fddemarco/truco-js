---
paths:
  - "backend/app/escoba/**"
  - "backend/app/games/escoba/**"
  - "backend/app/routers/escoba.py"
  - "backend/tests/escoba/**"
  - "backend/tests/test_escoba_api.py"
  - "docs/api/escoba.md"
  - "frontend/src/lib/escoba/**"
  - "frontend/src/routes/escoba/**"
  - "docs/reglamento-escoba-15.md"
---

# Escoba de 15

Rules: `docs/reglamento-escoba-15.md` (E1-E9), from the Juegos Bonaerenses' reglamento, cited by its articles.

- Formats parejas, mano a mano, tres and cuatro; target 15, 21 or 30; `assisted`. Offline too.
- It has browser bots and a lab (`card-game-bots.md`), and Modo Fiesta (`app/escoba/party.py`, `docs/party-mode.md` §11).

## Backend

- `app/escoba/game.py`: the muestra, the legal moves, what is left for the last to take, and the count (setenta included).
- The count stays in the view as `last_count` between hands.
- `player_stats` (the whole partida) and, once it ends, `full_hands` are kept by the session, not by the engine: older saves have none.
- After changing the engine: `make golden`, and the port in `lib/escoba/sim/` has to replay the games.

## Frontend

- `EscobaTable.svelte`, on the kit's `CardTable`: pick a card and tap what it lifts off the felt. The button plays only at 15, and a card with one thing to lift picks it by itself.
- `Count.svelte` is the count, between hands and in the end's second tab.
- `rules.ts` works out the lessons' answers (values, captures, sweeps, setenta).
