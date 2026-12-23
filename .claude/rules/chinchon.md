---
paths:
  - "backend/app/chinchon/**"
  - "backend/app/games/chinchon/**"
  - "backend/app/routers/chinchon.py"
  - "backend/tests/chinchon/**"
  - "backend/tests/test_chinchon_api.py"
  - "docs/api/chinchon.md"
  - "frontend/src/lib/chinchon/**"
  - "frontend/src/routes/chinchon/**"
  - "docs/reglamento-chinchon.md"
---

# Chinchón

- **Chinchón:** rules in `docs/reglamento-chinchon.md` (C1-C9, citing the Juegos Bonaerenses Chin-Chón reglamento's articles;
  the options are marked), engine in `backend/app/chinchon/` (cards.py: decks of 50 with two comodines, 48 or 40;
  melds.py: juegos, `arrange` and `lay_down`, the app laying everyone's juegos down at a cut;
  game.py: Hand, Partida; bots.py: server bots facil / normal / dificil), at the table in `backend/app/games/chinchon/` (ChinchonSession, its schemas) with `POST /api/chinchon` and `POST /api/chinchon/{id}/play` (robar, tirar, cortar).
  UI in `frontend/src/lib/chinchon/` (ChinchonSession, ChinchonTable, HandPanel), its home at `/chinchon`, what its setup offers in `lib/chinchon/setup.ts`, lessons at `/chinchon/learn` (`lib/chinchon/course.ts`), rules at `/chinchon/rules` (es/en).
  2 to 4 players; options: deck, limit 100 or 101, menos diez, reenganche, `assisted` (hints);
  offline like truco. The comodines are painted figures put on the deck's SVG card by `tools/art/comodines.py`.
  Bots in the browser and the lab as escoba's: `lib/chinchon/sim/` (melds.ts, game.ts), `lib/chinchon/bots/` (random, the server's levels, a tunable heuristic `heur`), `lib/chinchon/lab/`.
  Modo Fiesta: `app/chinchon/party.py` (docs/party-mode.md §11).

## Backend

- `backend/app/games/chinchon/`: chinchón at the table (imports no truco): session.py (ChinchonSession(TableGame): app.chinchon's Partida played by the seats, a step for each draw and each throw, server bots by level, the last hand's juegos kept as `last_hand` between hands;
  hidden: the mazo's draws and the card put face down to cut; `config` and `seats` from a ChinchonCreate;
  a comodín is a CardModel with suit `comodin`), schemas.py (ChinchonCreate, ChinchonPlay, ChinchonView extends TableView[ChinchonSeatView], ChinchonMoveView (a cut's points), ArrangementView, HandResultView).
  Routes in routers/chinchon.py
- `backend/app/chinchon/`: chinchón's rules (no web or DB imports; docs/reglamento-chinchon.md, cited as (C6.3)): cards.py (48-card Card, Comodin, decks of 50 / 48 / 40, points), melds.py (piernas, escaleras with one comodín at most, chinchón, `arrange`: the hand in juegos leaving the fewest points, `lay_down` with lay-offs on the table's juegos), game.py (Config: players, deck, limit, menos diez, reenganche;
  Hand: deal, draw, throw, cut, the pozo rebuilt once, the count;
  Partida: hands until one player is left), bots.py (ChinchonLevel facil / normal / dificil, `choose`) party.py: Modo Fiesta (§11: ChinchonModifier hooks `max_cut`, `clean_cut`, `pozo_open`, `rebuild`, `points`, `rejoin`;
  the catalogue; ChinchonParty).

## Frontend

- `frontend/src/lib/chinchon/`: chinchón: session.svelte.ts (ChinchonSession extends TableSession: `draw(source)`, `throwCard(card)`, `cut(card)`, a beat per step, others think THINK_MS before they draw), ChinchonTable.svelte (other players on top, the mazo and the pozo on the felt (tap one to draw), the hand at the bottom grouped in juegos or sorted by suit or number: pick a card, then Tirar (or tap it again) or Cortar, which says what the cut is worth;
  ✂ marks the cards that can cut), HandPanel.svelte (between hands: everyone's juegos, lay-offs and loose cards, the points;
  the winner at the end), Card.svelte (a card or a comodín), text.ts, types.ts, rules/es.md + en.md (shown at /chinchon/rules and in the table menu), rules.ts + course.ts (the lessons: Juegos, Cortar, Robar y tirar;
  answers worked out by rules.ts: isMeld, arrange, cutWith, a port of the engine's melds.py kept small for lessons).
  The table marks the view's `hint` (the mazo or pozo to draw from, the card to throw or cut with).
  routes/chinchon is its home (GameHome), setup.ts what its setup offers (2 to 4 players, deck, limit, menos diez, reenganche, hints), chinchon/learn its lessons.
  sim/ (melds.ts: cards as ids, juegos, arrange, layOff, layDown;
  game.ts: Hand, Partida; replayed against golden/chinchon.jsonl), bots/ (random, server (the three levels), heur;
  table.ts, roster.ts as escoba's), lab/ (play.ts: mano a mano, the target is the limit).
  variants.ts: what the table says for chinchón and for conga (`variantOf(view)`), both played here
