---
paths:
  - "frontend/src/lib/lab/**"
  - "frontend/src/lib/table/seatBots.ts"
  - "frontend/src/lib/table/roster.ts"
  - "frontend/src/lib/{escoba,chinchon}/{sim,bots,lab}/**"
---

# The browser bots of escoba and chinchón

- A `client_bot` seat is played by the host's browser like a person, through the game's normal view and `play` route, with the seat's token (`lib/table/seatBots.ts`). `bots/table.ts` turns a view into what the bot sees.
- `sim/` is a TypeScript port of the engine. The Python one is the spec: after changing it, run `make golden` and fix the port until its test replays the games.
  Escoba's table on this device plays with its `sim/` too (`escoba.md`), so a change there is a change of the game.
- The setup menus offer the server's levels and these bots by Elo (`bots/roster.json`).
- The lab is truco's, for these games: `cd frontend && pnpm games-lab <escoba|chinchon> bots|eval|tune|elo`. The comment on top of `lib/lab/cli.ts` has the options.
  Tuning spaces are in `lib/<game>/lab/spaces/` and the bots it saves in `lib/<game>/lab/notebook/bots/`. `elo` rewrites `roster.json` and `lab/ratings.md`.
