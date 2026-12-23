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

- **Escoba de 15:** rules in `docs/reglamento-escoba-15.md` (E1-E9, citing the Juegos Bonaerenses reglamento's articles), engine in `backend/app/escoba/` (game.py: Hand, Partida, the count;
  bots.py: server bots facil / normal / dificil), at the table in `backend/app/games/escoba/` (EscobaSession, its schemas) with `POST /api/escoba` and `POST /api/escoba/{id}/play`;
  join, view and seat reset are the shared `/api/games/...` routes, whose view is any game's (`game` says which).
  UI in `frontend/src/lib/escoba/` (EscobaSession, EscobaTable, CountPanel), its home at `/escoba` (Crear sala, Partida local, Aprender, Reglamento, Ajustes), what its setup offers in `lib/escoba/setup.ts`, lessons at `/escoba/learn` (`lib/escoba/course.ts`), rules at `/escoba/rules` (es/en).
  Formats parejas, mano a mano, tres, cuatro; target 15, 21 or 30;
  `assisted` (hints); offline like truco. Bots in the browser and the lab: a TypeScript port of the engine in `frontend/src/lib/escoba/sim/` (kept equal to Python by `make golden`), bots in `lib/escoba/bots/` (random, greedy = the server's levels, a tunable heuristic `heur`, a sampling search `pimc`), the lab adapter in `lib/escoba/lab/`.
  Modo Fiesta: `app/escoba/party.py` (docs/party-mode.md §11).

## Backend

- `backend/app/games/escoba/`: escoba de 15 at the table (imports no truco): session.py (EscobaSession(TableGame): app.escoba's Partida played by the seats, server bots by level, the count kept as `last_count` between hands;
  `seats(EscobaCreate)`), schemas.py (EscobaCreate, EscobaPlay, EscobaView extends TableView[EscobaSeatView], EscobaStepView, TeamCountView).
  Routes in routers/escoba.py
- `backend/app/escoba/`: escoba de 15's rules (no web or DB imports; docs/reglamento-escoba-15.md, cited as (E5.2)): cards.py (40-card Card, value towards 15, setenta), game.py (EscobaFormat, Config, Hand: deal, muestra, legal moves, play, the rest to the last taker, count;
  Partida: hands to the target), bots.py (EscobaLevel facil / normal / dificil, `choose`) party.py: Modo Fiesta (docs/party-mode.md §11: EscobaModifier hooks `on_reveal`, `count`, `resto`;
  the catalogue; EscobaParty, the run on the shared core).

## Frontend

- `frontend/src/lib/escoba/`: escoba de 15: session.svelte.ts (EscobaSession extends TableSession: `play(card, take)`, a beat per step, others think THINK_MS), EscobaTable.svelte (other players on top, table cards on the felt, the hand at the bottom: pick a card, then what it lifts;
  an escoba flashes the felt), CountPanel.svelte (the hand's count between hands, the winner at the end), text.ts (team names, events in words), types.ts, rules/es.md + en.md (shown at /escoba/rules and in the table menu), rules.ts + course.ts (the lessons: Sumar 15, La cuenta, Jugar con cabeza;
  every answer worked out by rules.ts: value, captures, sweeps, setenta).
  The table marks the view's `hint` in assisted mode (💡 on the card and its option, a line in words).
  routes/escoba is its home (GameHome), setup.ts what its setup offers (format, target, hints), escoba/learn its lessons.
  sim/ (game.ts: a port of the engine on the truco sim's card ids, replayed against golden/escoba.jsonl by sim.test.ts), bots/ (bots.ts: Obs, random, greedy, heur, pimc;
  table.ts: a seat's view to Obs and the move sent with the bot seat's token;
  roster.ts + roster.json: the rated bots and the ones OFFERED at the table), lab/ (play.ts: the `@juegos/lab` adapter, mano a mano;
  spaces/, notebook/bots/, ratings.md)
