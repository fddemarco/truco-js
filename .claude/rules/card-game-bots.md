---
paths:
  - "frontend/src/lib/lab/**"
  - "frontend/src/lib/table/seatBots.ts"
  - "frontend/src/lib/table/roster.ts"
  - "frontend/src/lib/{escoba,chinchon}/{sim,bots,lab}/**"
---

# The card games' browser bots and lab

- **Card games' browser bots and lab:** escoba and chinchón seat `client_bot` bots (a roster name): the host's browser plays them like a person, through the normal view and play routes with the seat token from `bot_tokens` (`frontend/src/lib/table/seatBots.ts`;
  each game's `bots/table.ts` turns its view into the bots' observation;
  the views carry what was seen: escoba's `lifted` and `last_taker`, chinchón's `pozo_cards` and `known`).
  The setup menus offer the server levels and the browser bots by Elo, the strongest as the champion (`bots/roster.json`, written by `pnpm games-lab <game> elo`).
  `pnpm games-lab <game> bots|eval|tune|elo` (`frontend/src/lib/lab/`) is the lab's command line for both.

## Frontend

- `frontend/src/lib/lab/`: the lab's command line for escoba and chinchón (Node only): games.ts (each game's adapter, baselines, folders), cli.ts (`pnpm games-lab <game> bots|eval|tune|elo`)
