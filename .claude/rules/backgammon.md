---
paths:
  - "backend/app/backgammon/**"
  - "backend/app/games/backgammon/**"
  - "backend/app/routers/backgammon.py"
  - "backend/tests/backgammon/**"
  - "backend/tests/test_backgammon_api.py"
  - "docs/api/backgammon.md"
  - "frontend/src/lib/backgammon/**"
  - "frontend/src/routes/backgammon/**"
  - "docs/reglamento-backgammon.md"
  - "tools/backgammon/**"
---

# Backgammon

- **Backgammon** (`/backgammon`, 2 players): a partido to 1, 3, 5 or 7 points, with the doubling cube or without it (`cubo`, off by default).
- Its rules are in `docs/reglamento-backgammon.md` (B1-B8), from the international ones: there is no Argentine reglamento.
- Options: `target`, `cubo`, `assisted`. Offline too, and two people on one device. No browser bots, lab or Modo Fiesta.
- **Points are always numbered from their own player's side**: 1 to 6 home, 24 the farthest, 25 the bar, 0 off. The rival's `p` is `25 - p`. A side is 26 counts, in Python and in TypeScript.
- **A turn is chosen in the browser and sent whole.** `rules.ts` says what can move meanwhile, and the engine checks it all again. `backend/tests/backgammon/test_shared.py` keeps the two equal on `turns.json` (write it again with `uv run python -m tests.backgammon.test_shared`).
- The table, not the player, passes for whoever can't move (B3.7, B4.4).
- People here don't know the game: keep its texts for someone who never played, and its words (casilla, casa, barra, comer, sacar) as in `docs/ui-decisions/2026-12-23-backgammon-table.md`.

## Backend

- `backend/app/backgammon/`: the rules, with no web or DB imports.
- `board.py`: Position, `legal` (the next moves that keep as many dice playable as can be, B3.5), `plays` (every board a roll can leave).
- `game.py`: Partida (roll, move, pass, the cube) and Partido (the score, Crawford).
- `bots.py`: `facil` (half its turns without care), `normal` (by eye), `dificil` (the network, a roll ahead).
- `evaluate.py`: what a board is worth to the network, and what that is worth at the partido's score.
- `network.py` is generated: `uv run tools/backgammon/train.py` (about 20 minutes; `--check 4000` only compares its moves with the engine's). `evaluate.py` and the tool must see a board the same way: change them together and train again (`docs/adr/2026-12-23-backgammon-bot-learned-by-self-play.md`).
- `backend/app/games/backgammon/`: the table (BackgammonSession), its models and `POST /api/backgammon`, `POST /api/backgammon/{id}/play` (tirar, mover, doblar, aceptar, rechazar).

## Frontend

- `frontend/src/lib/backgammon/layout.ts`: where everything lies, for the 3D board and the flat one. In a tall window the board stands on its end (`turnTall`).
- `show.ts`: `BoardShow`, what the table asks of whatever draws the board: `scene.ts` (three.js, only through `await import`) or `FlatBoard.svelte` (without WebGL, and in the tests) on `Board.svelte`, which also draws the lessons' and examples' boards.
- `scene.ts` throws the shared dice (`$lib/stage/dice`) in a tray, then takes them to the middle of the board.
- `BackgammonTable.svelte`: choosing a turn, undo, the cube, the keys (space, Enter, backspace, Escape). It replays the rival's turn checker by checker.
- `session.svelte.ts`: the beats. The server waits about the same times (`SHOW_MS` in the backend's session): change them together.
- `figures.ts`: the boards of the lessons and the guide. What is lit in them comes from `rules.ts`.
