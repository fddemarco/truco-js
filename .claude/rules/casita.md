---
paths:
  - "backend/app/casita/**"
  - "backend/app/games/casita/**"
  - "backend/app/routers/casita.py"
  - "backend/tests/casita/**"
  - "backend/tests/test_casita_api.py"
  - "docs/api/casita.md"
  - "frontend/src/lib/casita/**"
  - "frontend/src/routes/casita/**"
  - "docs/reglamento-casita-robada.md"
---

# Casita robada

- **Casita robada** (`casita` in the code): rules in `docs/reglamento-casita-robada.md` (R1-R7;
  there is no official reglamento, so it writes down the common rules, cites its sources and marks what the app adds), engine in `backend/app/casita/` (game.py: Hand (a card does one thing a turn: levantar, robar, agregar or, when nothing else can be done, tirar;
  the redeals, the rest of the table, the count), Partida; bots.py: server bots facil / normal / dificil, the last one playing out deals of the cards it hasn't seen), at the table in `backend/app/games/casita/` (CasitaSession, its schemas) with `POST /api/casita` and `POST /api/casita/{id}/play`.
  UI in `frontend/src/lib/casita/` (CasitaSession, CasitaTable, House: a casita under its roof with its count, ResultPanel, flights.ts: the cards on their way), its home at `/casita`, what its setup offers in `lib/casita/setup.ts`, lessons at `/casita/learn` (`lib/casita/course.ts`), rules at `/casita/rules` (es/en).
  2 to 4 players, each alone; options: `target` (1, 2 or 3 manos to win), `assisted` (hints);
  offline like truco. No browser bots, lab or Modo Fiesta.

## Backend

- `backend/app/games/casita/`: casita robada at the table (imports no truco): session.py (CasitaSession(TableGame): app.casita's Partida played by the seats, server bots by level, the last hand kept as `last_hand`;
  the hint is worked out once per turn, since a dificil bot plays out deals to find it;
  the wait before a deal counts the moves the table still has to show, SHOW_MS), schemas.py (CasitaCreate, CasitaPlay, CasitaView extends TableView[CasitaSeatView] (each seat's `casita`, how many cards, and its `top`), CasitaMoveView, CasitaResultView).
  Routes in routers/casita.py
- `backend/app/casita/`: casita robada's rules (no web or DB imports; docs/reglamento-casita-robada.md, cited as (R4.2)): game.py (Config: players, target;
  Hand: the deal and the redeals, `legal`, `play`: levantar, robar, agregar, tirar;
  who gets the rest of the table, the count; Partida: hands won up to the target), bots.py (CasitaLevel facil / normal / dificil, `choose`: at random, the move worth most now, or the best of DEALS sampled deals played out)

## Frontend

- `frontend/src/lib/casita/`: casita robada: session.svelte.ts (CasitaSession extends TableSession: `play(move)`, a beat per step, others think THINK_MS), CasitaTable.svelte (other players on top, each with their casita beside them, the table's cards on the felt (`arrange` in types.ts: a card keeps its place until someone takes it), this seat's casita and hand at the bottom: a card that does one thing is played with one tap, one that could do more lights up the places it can go and the next tap chooses), House.svelte (a casita: the pile's top card under a roof with the count, or the empty lot), flights.ts (the cards on their way, from the places measured before and after a move by their `data-place`), ResultPanel.svelte (between hands: everyone's cards;
  the winner at the end), CasitaPage.svelte, text.ts, types.ts, rules/es.md + en.md, rules.ts + course.ts (the lessons: Llevarse cartas, Robar la casita, Cuidar la casita;
  rules.ts works out the answers). Assisted mode marks the view's `hint`.
  routes/casita is its home (GameHome), setup.ts what its setup offers (2 to 4 players, manos to win, hints), casita/learn its lessons.
  No browser bots or lab
