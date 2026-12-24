---
paths:
  - "frontend/src/lib/setup/**"
  - "frontend/src/lib/room/**"
  - "backend/app/games/room*.py"
  - "backend/app/routers/rooms.py"
---

# Setting up a table, and rooms

- **Online games start as a room**, whichever the game (`backend/app/games/room.py`, `/api/rooms`, ADR 0011 and 0012;
  what it needs of each game is in its `GameEntry`): a stored `TableGame` where people gather at the game's link and the host sets it up;
  starting puts the game in the same row (same id, same tokens), and the finished game can go back to its room.

## Backend

- `backend/app/games/room.py`: Room (ADR 0011): where an online game of any kind is set up, a TableGame that deals nothing.
  People join in turns (a free place, a bot's, or waiting), the host (a member, by their seat token) sets the options, moves, shuffles, seats bots and starts;
  `successor` puts the game in the room's row, which keeps the room for `again`.
  room_games.py asks the game's entry (`app/games/<id>/entry.py`: places, teams, the create body;
  ADR 0012), room_schemas.py has its models (RoomOptions: each game's options told apart by `game`), routers/rooms.py its routes

## Frontend

- `frontend/src/lib/setup/`: setting up a table of any game: game.ts (SetupGame: what the shared screens need of a game: sizes, Personalizar's fields, facts, its BotMenu, the create request;
  partyOf / withParty), games.ts (setupOf: every game's lib/<id>/setup.ts), cards.ts (cardGame: every other game's, from a list of options each, in lib/<game>/setup.ts;
  the last table kept in localStorage `setup:<game>`), truco.svelte.ts (TRUCO), options.ts (truco's TableSetup and scoring to its options and back), PointsPage.svelte (the points of each canto), variants.ts (the versions of truco, docs/truco-variants.md: named sets of the table's variants, `versionOf`/`withVersion`) and VariantsPage.svelte (the variants one by one), setup.ts (truco's TableSetup: size 2/4/6, soloRedondas, mode, party, a bot per size;
  formatOf; the last one kept in localStorage `tableSetup`), bots.ts (a bot choice as a string: its card, the short list, every group, the seat it makes;
  championOf a size), seats.ts (the places on this device: random characters, the dice, swapping characters), sheets.ts (which floating menu is open, as a shallow-routing history entry `page.state.sheet`, so the phone's back button closes it;
  inner pages stack), Sheet.svelte (the floating menu: a native modal dialog, from the bottom edge on a phone, centered on a computer), SetupOptions.svelte (how many play, Personalizar and Modo Fiesta with their menus), BotChoice.svelte (its menus: a few bots and the dice, all of them, the builder), SeatTile, Segmented, Toggle, OptionButton, PartySheet, LocalSetup.svelte (the screen; `wholeTeam` of a SetupGame: the partners' places are this player's too;
  creates the table with table/create.ts), testNav.svelte.ts (stand-ins for $app in tests)
- `frontend/src/lib/room/`: the room of an online game (ADR 0011, 0012), at the game's own link: room.svelte.ts (createRoom from the last table;
  RoomSession extends TableSession: enter, and the host's configure, move, shuffle, setBots, remove, begin;
  enterGame: this browser's seat, host token and bots once the game is on), RoomPage.svelte (the session;
  comes in by itself once the profile has a name), RoomScreen.svelte (the room for its game's SetupGame;
  the host's screen: invite, SetupOptions, places moved with two taps or by dragging, the dice, bots, start with bots in the free places;
  a guest reads the same room), PlaceTile.svelte
