---
paths:
  - "backend/app/games/{session,views,setup,schemas,stats,examples}.py"
  - "backend/app/games/truco/**"
  - "frontend/src/lib/truco/engine/{session,views,setup,stats,bots}.ts"
  - "backend/app/truco/codes.py"
  - "backend/app/routers/{games,bots}.py"
  - "backend/tests/{test_session,test_games_api,test_client_bots,test_stats}.py"
---

# Truco at the table

On this device it is `TrucoTable` (`frontend/src/lib/truco/engine/session.ts`), and online `GameSession` in Python, frozen: what this file says is true of both, and `truco-engine.md` says how they are kept equal.

`GameSession` (`session.py`) is truco's `TableGame`. It was here before the others, so its files sit in `app/games/` itself, and it moves through `/api/games/{id}/act` and `/signal` instead of a `play` route.
What every game shares is in `game-platform.md`, the rules in `truco-engine.md`, the routes in `docs/api.md`.

## Seats and what each one sees

- Three a side: seats 0-1-2 on one side of the table and 3-4-5 going on around it. Two a side: 0-1 and 2-3. Rivals face each other.
- A view has only the signals of the player its camera is on (`look`), and its own. A spectator sees no card information: no hand, tally or signals.
- `SeatView.played` keeps each seat's cards of the hand, every duel's, until the next deal.
- In strict mode the envido's events say only what a table would hear: a losing tally is "son buenas" (11.5).

## Between hands

The table deals 3 s after a hand in strict mode, and 6 s in interactive mode, where claims stay open until the deal. `speed` shortens both. Nobody cuts.

## Client-side bots (ADR 0010)

- A `client_bot` seat is a bot to everyone else, played by the host's browser in every format and mode. It reads `GET /{id}/bot` with the seat's token (`BotState`) and moves with `POST /{id}/bot`, in the sim's integer codes (`app/truco/codes.py`).
- The server's bot plays what the sims can't: declaring, pardons, objections, and the hands that `_sim_contest` refuses. The browser hands it a move with a null action.
- In interactive mode they make signals too, on their turn of a full table hand, and notice a person's by the strict chances (`docs/adr/2026-12-27-a-bots-signal-waits-for-the-person.md`).
- Alone against a person they only let one slip, in the browser: the engine never knows (`lib/story/tells.svelte.ts`).
- The table waits while the host is away.

## Names and pictures

- There are ten characters. The chosen ones are kept (a repeat loses it), and the rest draw a free one. A preset bot is named after its character.
- Only bots wear a marker.
