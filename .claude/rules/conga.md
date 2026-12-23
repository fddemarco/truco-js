---
paths:
  - "backend/app/conga/**"
  - "backend/app/games/conga/**"
  - "backend/app/routers/conga.py"
  - "backend/tests/conga/**"
  - "backend/tests/test_conga_api.py"
  - "docs/api/conga.md"
  - "frontend/src/lib/conga/**"
  - "frontend/src/routes/conga/**"
  - "docs/reglamento-conga.md"
---

# Conga

- **Conga** (`/conga`, 2 to 4 players): chinchón's sibling, written as what it changes of it, not as a copy (ADR 0018).
  Rules in `docs/reglamento-conga.md` (K1-K9; there is no official reglamento, so it cites its sources and falls back on chinchón's rules): the as de oros is the comodín (decks of 40 or 48;
  50 has two painted ones), the mano opens with eight cards, nobody cuts in the first round, holding both comodines or ending over the limit, and nobody lays cards off after a menos diez.
  Engine in `backend/app/conga/` (game.py subclasses chinchón's Config, Hand and Partida;
  bots.py: facil / normal / dificil), at the table in `backend/app/games/conga/` (CongaSession subclasses ChinchonSession;
  the move and the view are chinchón's, `game` says which) with `POST /api/conga` and `POST /api/conga/{id}/play`.
  The UI is chinchón's table (`lib/chinchon/variants.ts`: what it says for each), with its own home, setup, lessons and rules in `frontend/src/lib/conga/`.
  Options: deck, limit 70, 100 or 150, reenganche, `assisted`.
  Offline like truco. A change to chinchón's engine or table must pass conga's tests too.
  No browser bots, lab or Modo Fiesta.

## Backend

- `backend/app/games/conga/`: conga at the table (docs/adr/0018): session.py (CongaSession(ChinchonSession): conga's partida and bots, the as de oros of a request as the comodín, `cut_blocked` in the view), schemas.py (CongaCreate;
  a move and the view are chinchón's, `game` says which). Routes in routers/conga.py
- `backend/app/conga/`: conga's rules, written as what they change of chinchón's (docs/reglamento-conga.md, cited as (K6.2);
  docs/adr/0018: the one game that imports another): game.py (Config: decks with the as de oros as comodín, limits, reenganche;
  Hand: the mano opens with eight cards, the cuts refused (`no_cut`), no lay-offs after a menos diez;
  Partida), bots.py (facil, normal = chinchón's, dificil = a port of the lab's `heur-tuned-1`;
  `known` and `unseen`: what the table saw). A change to chinchón's engine must pass tests/conga too

## Frontend

- `frontend/src/lib/conga/`: conga, at chinchón's table (docs/adr/0018): setup.ts, rules.ts (chinchón's `juegos` with the as de oros as comodín) + course.ts (the lessons: Juegos, La mano, Cortar), rules/es.md + en.md;
  routes/conga is its home, conga/local, conga/learn and conga/rules
