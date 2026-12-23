---
paths:
  - "backend/app/palabras/**"
  - "backend/app/games/palabras/**"
  - "backend/app/routers/palabras.py"
  - "backend/tests/palabras/**"
  - "backend/tests/test_palabras_api.py"
  - "docs/api/palabras.md"
  - "frontend/src/lib/palabras/**"
  - "frontend/src/routes/palabras/**"
  - "docs/reglamento-palabras.md"
  - "tools/words/**"
---

# Letrero (palabras)

- **Letrero** (`palabras` in the code; the name on screen is `NAME` in `frontend/src/lib/palabras/types.ts`, so it changes in one place, besides the docs): a crossword board game for 2 to 4, in Spanish or English (`lengua`, whatever the app's language).
  The board, tile counts, values and bonus are our own, never those of the trademarked game, whose name doesn't appear in the app either.
  Rules in `docs/reglamento-palabras.md` (P1-P7), engine in `backend/app/palabras/` (tiles.py, board.py: squares, checking and counting a play;
  lexicon.py: the dictionaries; moves.py: every legal play; game.py: Partida;
  bots.py: server bots facil / normal / dificil, which differ by the words they know and how many points they aim for), at the table in `backend/app/games/palabras/` with `POST /api/palabras` and `POST /api/palabras/{id}/play` (jugar, cambiar, pasar).
  The dictionaries (`backend/app/palabras/words/`) are built by `uv run tools/words/build.py` from free word lists: licences and why in ADR 0015;
  add or remove a word in `tools/words/*.txt` and rebuild. UI in `frontend/src/lib/palabras/` (PalabrasSession, PalabrasTable, Board, tray.svelte.ts: the tiles being placed;
  board.ts counts a play before it is sent, on `tiles.json`, kept equal to Python by `tests/palabras/test_shared.py`), its home at `/palabras`, setup, lessons and rules like every game.
  Offline like truco. No browser bots, lab or Modo Fiesta.

## Backend

- `backend/app/games/palabras/`: Letrero, the word game, at the table (imports no truco): session.py (PalabrasSession(TableGame): one deal and no waits;
  `deal_step` moves along so the last two rounds of steps are kept;
  the hint is searched once per turn), schemas.py (PalabrasCreate, PalabrasPlay, PalabrasView extends TableView[PalabrasSeatView], WordPlayView, PalabrasHintView).
  Routes in routers/palabras.py
- `backend/app/palabras/`: Letrero's rules (no web or DB imports; docs/reglamento-palabras.md, cited as (P4.2)): tiles.py (Lengua, TILES per language, `?` a comodín), board.py (13 by 13, SQUARES as a pinwheel from ARM;
  `Board.play` checks a placement and counts it; UnknownWords), lexicon.py (reads words/<lengua>.dawg as uint32 edges;
  `lexicon`, `common`, `unsaid`), moves.py (`plays`: every legal play, by anchors and cross checks), game.py (Partida: jugar, cambiar, pasar, the end), bots.py (PalabrasLevel: the words each knows, the points it aims for, what it leaves on the rack), words/ (built by tools/words/build.py, licences in LICENSES.md;
  ADR 0015)

## Frontend

- `frontend/src/lib/palabras/`: Letrero, the word game (NAME in types.ts): session.svelte.ts (PalabrasSession extends TableSession: `play(placed)` answers the words the dictionary refused, `swap(letters)`, `pass()`;
  others think, our own turn shows at once), board.ts (squares and tiles from tiles.json;
  `count`: a placement's words and points, or why it isn't a play), tray.svelte.ts (Tray: the rack's order, the tiles put down so far, the cursor;
  `sync` with the server's rack), PalabrasTable.svelte (upright: players, board, what was played, rack;
  wide: the board at full height and the rest beside it; dragging, tapping and typing), Board.svelte (also the lessons', cropped), Tile, Legend, EndPanel, Figure.svelte (what the lessons draw), PalabrasPage.svelte, text.ts, setup.ts (2 to 4 players, the words' language, hints), rules/es.md + en.md, course.ts (the lessons: Poner palabras, Los puntos, Comodines y final;
  answers by `count`). No browser bots or lab
