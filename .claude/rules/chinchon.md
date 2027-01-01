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

Rules: `docs/reglamento-chinchon.md` (C1-C9), from the Juegos Bonaerenses' Chin-Chón reglamento, cited by its articles. The options are marked there.

- 2 to 4 players. Options: deck (50 with two comodines, 48 or 40), limit 100 or 101, menos diez, reenganche, `assisted`. Offline too.
- It has browser bots and a lab (`card-game-bots.md`), and Modo Fiesta (`app/chinchon/party.py`, `docs/party-mode.md` §11).
- **Conga is built on this engine and this table** (`conga.md`): a change here must pass conga's tests too.

## Backend

- `app/chinchon/melds.py`: `arrange` puts a hand in the juegos that leave the fewest points, and `lay_down` lays everyone's at a cut, with the lay-offs. The app does it, not the players.
- What others can't see: the draws from the mazo, and the card put face down to cut.
- A comodín is a card with the suit `comodin`.
- `player_stats` (the whole partida) are kept by the session, not by the engine: older saves have none. Conga has them too, but no achievements.
- After changing the engine: `make golden`, and the port in `lib/chinchon/sim/` has to replay the games.

## Frontend

- `ChinchonTable.svelte`, on the kit's `CardTable`: tap the mazo or the pozo to draw; pick a card, then Tirar (or let it go over the felt), or Cortar, which says what the cut is worth and takes two taps. ✂ marks the cards that can cut.
- `HandResult.svelte` is how everyone laid down, between hands and in the end's second tab.
- `rules.ts` is a small port of `melds.py`, for the lessons.
- `variants.ts` has what the table says for chinchón and for conga (`variantOf(view)`).
