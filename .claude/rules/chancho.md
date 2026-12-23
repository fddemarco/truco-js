---
paths:
  - "backend/app/chancho/**"
  - "backend/app/games/chancho/**"
  - "backend/app/routers/chancho.py"
  - "backend/tests/chancho/**"
  - "backend/tests/test_chancho_api.py"
  - "docs/api/chancho.md"
  - "frontend/src/lib/chancho/**"
  - "frontend/src/routes/chancho/**"
  - "docs/reglamento-chancho-va.md"
---

# Chancho va

- **Chancho va:** rules in `docs/reglamento-chancho-va.md` (V1-V8;
  there is no official reglamento, so it writes down the common rules and cites its sources), engine in `backend/app/chancho/` (cards.py: a deck of one number per player in four suits;
  game.py: Round (the simultaneous pass, the hands put down with their times, the round's end), Partida (letters of CHANCHO, eliminación);
  bots.py: server bots facil / normal / dificil, which choose a card and put the hand down after a delay drawn per level), at the table in `backend/app/games/chancho/` (ChanchoSession, its schemas) with `POST /api/chancho` and `POST /api/chancho/{id}/play` (pasar, chancho).
  It is a race on a stateless API: the session keeps when each bot puts its hand down and applies those times when a request (or `tick`) comes after them;
  during a race `deal_at` is the race's deadline (5 s, V6.3) so clients ask then;
  a person's follow is placed at the first hand's time plus the `reaction_ms` their browser measured since it first showed that hand, so polling and the network don't count.
  UI in `frontend/src/lib/chancho/` (ChanchoSession, ChanchoTable, RoundPanel), its home at `/chancho`, what its setup offers in `lib/chancho/setup.ts`, lessons at `/chancho/learn` (`lib/chancho/course.ts`), rules at `/chancho/rules` (es/en).
  3 to 6 players; options: eliminación, `assisted` (hints); offline like truco;
  several people play online, each on their own device. No browser bots, lab or Modo Fiesta yet.

## Backend

- `backend/app/games/chancho/`: chancho va at the table (imports no truco): session.py (ChanchoSession(TableGame): app.chancho's Partida played by the seats;
  the race on the table's clock: `pending` holds when each bot puts its hand down, applied by `tick`/any request once due (`_advance`);
  a person's follow lands at the first hand's time plus their `reaction_ms` (150 ms at least, never later than now);
  `deal_at` is the race's deadline while it runs; bots holding four show as having chosen, so the view tells nothing;
  hints from a dificil bot), schemas.py (ChanchoCreate, ChanchoPlay, ChanchoView extends TableView[ChanchoSeatView], RaceView, RoundResultView, ChanchoHintView).
  Routes in routers/chancho.py
- `backend/app/chancho/`: chancho va's rules (no web or DB imports; docs/reglamento-chancho-va.md, cited as (V6.3)): cards.py (a number per player in four suits: `deck(players)`), game.py (Config: players, eliminación;
  Round: the deal, the simultaneous pass, `plant(seat, at)` with explicit times in ms, a mano en falso, `resolve(now)` at the deadline or once every hand is down;
  Partida: rounds, the dealer's turn, letters of CHANCHO, the eliminated), bots.py (ChanchoLevel facil / normal / dificil: `choose` a card of the number held fewest, `plant_delay`, `follow_delay`)

## Frontend

- `frontend/src/lib/chancho/`: chancho va: session.svelte.ts (ChanchoSession extends TableSession: `pass(card)`, `chancho()`;
  short beats, everyone moves at once; notes when this browser first showed another hand down and sends `reaction_ms` with the follow (`reaction()`), a move the race made stale is refused quietly and the table catches up), ChanchoTable.svelte (other players on top with their letters, a ✓ once they chose and a ✋ once their hand is down;
  the felt says the numbers in play or shows the race; the four cards: tap one to pass it, tap another to change it;
  the big ✋ button, keys 1-4 and space), RoundPanel.svelte (between rounds: who gathered four or went down en falso, the hands in order with their time, who got a letter, the standings;
  the chancho or the winner at the end), ChanchoPage.svelte, text.ts (numberName: the numbers' Spanish plurals, a game term;
  eventText), types.ts, rules/es.md + en.md, rules.ts + course.ts (the lessons: Cuatro iguales, La mano;
  rules.ts works out the answers: fourOf, goodPass, letterFor).
  The table marks the view's `hint` (the card to pass, or the hand down).
  routes/chancho is its home (GameHome), setup.ts what its setup offers (3 to 6 players, eliminación, hints;
  nobody shares the device), chancho/learn its lessons. No browser bots or lab yet
