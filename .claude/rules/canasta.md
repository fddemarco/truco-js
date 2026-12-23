---
paths:
  - "backend/app/canasta/**"
  - "backend/app/games/canasta/**"
  - "backend/app/routers/canasta.py"
  - "backend/tests/canasta/**"
  - "backend/tests/test_canasta_api.py"
  - "docs/api/canasta.md"
  - "frontend/src/lib/canasta/**"
  - "frontend/src/routes/canasta/**"
  - "docs/reglamento-canasta.md"
---

# Canasta

- **Canasta:** rules in `docs/reglamento-canasta.md` (T1-T11; there is no official Argentine reglamento, so it is classic canasta as Pagat describes it, citing each source), engine in `backend/app/canasta/` (cards.py: 108 cards, two English decks and four jokers, their values;
  melds.py: juegos, the cheapest way to open and the best way to put a whole hand down;
  game.py: Hand (drawing, the pozo and when it is frozen, red threes, asking the partner, cutting, the count), Partida;
  bots.py: server bots facil / normal / dificil, the last one dealing the hidden cards and playing its choices out), at the table in `backend/app/games/canasta/` (CanastaSession, its schemas) with `POST /api/canasta` and `POST /api/canasta/{id}/play`.
  UI in `frontend/src/lib/canasta/` (CanastaSession, CanastaTable, Side, Meld, plan.svelte.ts: the cards picked and the juegos set aside to open;
  HandPanel), its home at `/canasta`, what its setup offers in `lib/canasta/setup.ts`, lessons at `/canasta/learn` (`lib/canasta/course.ts`), rules at `/canasta/rules` (es/en).
  Formats parejas, mano a mano, tres; target 5000, 3000 or 1500;
  `assisted` (hints); offline like truco. The English deck is shared: `backend/app/cards/english.py`, `$lib/englishCards.ts`.
  No browser bots, lab or Modo Fiesta yet.

## Backend

- `backend/app/games/canasta/`: canasta at the table (imports no truco): session.py (CanastaSession(TableGame): app.canasta's Partida played by the seats, server bots by level, the last hand kept as `last_hand`;
  the wait before a deal counts the moves the table still has to show, SHOW_MS and SHOW_END_MS, equal to the frontend's beats;
  the view gives the ways to take the pozo, `takes`, and to cut, `way_out`, so no client works them out), schemas.py (CanastaOptions, CanastaCreate, CanastaPlay, CanastaView(TableView[CanastaSeatView]), CanastaSideView, CanastaHandResultView).
  Routes in routers/canasta.py
- `backend/app/canasta/`: canasta's rules (no web or DB imports; docs/reglamento-canasta.md, cited as (T5.2)): cards.py (a Joker beside the English cards, what each is worth, `full_deck` of 108), melds.py (Meld, Lay, `refusal`;
  `opening`: the cheapest juegos worth the minimum; `way_out`: the best way to put a whole hand down), game.py (CanastaFormat, Config;
  Hand: phases robar / jugar / responder, the pozo and when it is frozen, red threes, asking the partner, cutting, `known`: the cards everyone saw a player take;
  Partida: hands to the target), bots.py (CanastaLevel facil / normal / dificil, `choose`;
  dificil weighs its choices by dealing the hidden cards WORLDS times and playing each out)

## Frontend

- `frontend/src/lib/canasta/`: canasta: session.svelte.ts (CanastaSession extends TableSession: `draw`, `take(lays)`, `layDown(lays)`, `throwCard(card)`, `cut`, `ask`, `answer`, `stop`;
  a beat per step, its times are the backend's SHOW_MS), CanastaTable.svelte (the other players in a thin row;
  on the felt the rivals' juegos, the mazo and the pozo, ours, one over the other on a phone and side by side on a wide felt by a container query;
  the four buttons in fixed places; the hand), plan.svelte.ts (Plan: the cards picked, by key since two decks repeat every card, what they would lay down or why not, the juegos set aside until they are worth the opening), Side.svelte + Meld.svelte (a side's juegos, sized so all fit;
  a canasta squared into a pile with its band), layout.ts (the hand in rows, the juegos' width), HandPanel.svelte (between hands: each side's count line by line, the cards left), Card.svelte (an English card or a joker), text.ts, types.ts, rules.ts (what a juego is, `readLays`: the juegos a selection makes;
  also works out the lessons' answers), course.ts + Figure.svelte (the lessons: Juegos y canastas, El pozo, Cortar y contar), rules/es.md + en.md, setup.ts.
  routes/canasta is its home (GameHome). No browser bots or lab yet
