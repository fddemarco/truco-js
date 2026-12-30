---
paths:
  - "frontend/src/lib/setup/**"
  - "frontend/src/lib/room/**"
  - "backend/app/games/room*.py"
  - "backend/app/routers/rooms.py"
---

# Setting up a table, and rooms

- **Every game offers two ways to play:** Crear sala (a room, for a game online) and Partida local (`/<game>/local`, everyone on this device: this player and bots and, in most games, more people).
  Both are one screen, with every option in a floating menu. What they look like is in `docs/table-design.md`, Screens and chrome.
- **A game only lists what it has** in its `SetupGame` (`lib/<game>/setup.ts`): sizes, options, facts, bots and the create request. It has no setup screen of its own.
  Most build it with `cardGame` (`cards.ts`); truco's is `truco.svelte.ts`.
- `sharesDevice` says if several people can play on one device, passing it. Truco and chancho va don't have it (`docs/ui-decisions/2026-12-27-truco-is-one-person-per-device.md`).
  Playing for the whole team is another thing: one person, with every hand of their side.
- A bot choice is a string (`bots.ts`). The floating menus are history entries (`sheets.ts`), so a phone's back button closes them.
- The last table is kept in the browser: `setup:<game>`, and `tableSetup` for truco.
- Truco's versions (`variants.ts`) are named sets of the table's variants, and live in the frontend only (`docs/truco-variants.md`).

## Rooms (ADR 0011, 0012)

- A room is a stored `TableGame` that deals nothing. Starting puts the game in the same row, with the same id and the same tokens (`successor`), and a finished game can go back to its room (`again`).
- They are only there with the `online` flag, off for now: a home shows Partida local alone. To try them, `make dev` and `/dev`.
- The host is a member like the rest: they set the options, move people, seat bots and start.
- What a room needs of a game (places, teams, the create body) comes from its `GameEntry`.
- In the browser, `RoomSession` extends `TableSession`, and `enterGame` hands over the seat, the host token and the bots.
