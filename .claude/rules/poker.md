---
paths:
  - "backend/app/poker/**"
  - "backend/app/games/poker/**"
  - "backend/app/routers/poker.py"
  - "backend/tests/poker/**"
  - "backend/tests/test_poker_api.py"
  - "docs/api/poker.md"
  - "frontend/src/lib/poker/**"
  - "frontend/src/routes/poker/**"
  - "docs/reglamento-poker.md"
  - "tools/poker/**"
---

# Póker

Texas Hold'em without limit, 2 to 6 players, as a closed tournament.
Rules: `docs/reglamento-poker.md` (H1-H9): the game from Pagat, the tournament from the TDA rules.

- **The chips live only inside the game** (ADR 0019): never a balance, purchases or prizes.
- Options: `stack`, `pace` (hands per level of blinds), `assisted`. Offline too. No browser bots, lab or Modo Fiesta.
- The moves have their usual name in each language (No voy / Fold).

## Backend

- `hands.py` gives a hand one number, and the higher wins. `game.py` has the blinds, the bets, the side pots and the showdown.
- `preflop.py` is generated. After changing what a hand is worth: `cd backend && uv run python ../tools/poker/preflop.py`.
- What others can't see: the deck, and the cards not shown.
- `SHOW_MS` and `QUICK` in the session are the frontend's beats: change them together.

## Frontend

- `seating.ts` has the places around the oval, one set for a tall room and one for a wide one.
- `BetPanel.svelte` and `bets.ts`: the sizes, brought to what is legal. Keys Q, E, R and the arrows.
- `PokerCard.svelte` is redrawn when it is narrow, so that a phone can read it.
- `hands.ts` reads a hand for the lessons, checked against the engine with `hands.json`.
