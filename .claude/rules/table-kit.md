---
paths:
  - "frontend/src/lib/table/**"
---

# The table kit every table game shares

## Frontend

- `frontend/src/lib/table/`: the table kit every table game shares, written against TableView (types.ts: the server's shared view fields;
  nextDeal) and importing no game (table.test.ts checks): session.svelte.ts (TableSession<V, B>: tokens (X-Seat-Token header, never URLs), show() (stale/same-version/seat switch), the beat queue, a poll 2 s after the last answer (`POLL_MS`;
  chancho 1 s, `pollMs`), one at a time (none while hidden; the API is serverless, so there is no push) plus one request right at `deal_at`, join/resetSeat/choose/setLook, forfeit/end, `leave` sent when the page closes or the table is left (keepalive), errors (404 home, 403 a freed seat, offline);
  hooks a game overrides: beatsFor, land, refreshed, arrived; joinSeat;
  a room and its game are two kinds of view at one address: `onTurned` hands the page over, `again` goes back to the room, `roomOpen` when someone already did), invite.ts (the share sheet, else the clipboard), beats.ts (Beat, BeatQueue, isNewer: drops stale views), storage.ts (the games this browser plays in localStorage: seat and host tokens, hosted bots, assisted mode, kept as training material;
  pruned after a week), notice.ts + NoticeDialog.svelte (why a table sent the player to the hub, said there once in a pop-up: seats that didn't fill, a wrong link or a deleted game, an offline game of another browser), Lobby.svelte (seats, share link, join, the host frees seats;
  `seatNote` for the game's word on a seat), TableShell.svelte (error banner, the ping at the very top (on a phone under the menu button), Lobby, the wait for players who left (AwayPlayers.svelte: their countdown, the host's "free seat"), giving up or ending the game (exit.ts: the context a table's menu asks through, `canExit`;
  ExitDialog.svelte confirms) and the screen after (MatchEnded.svelte, from the view's `ended`), seat switcher, hot-seat curtain (none between `mates`: the seats one person plays at once, `team` in createTable, kept in storage.ts; the session turns to the one with the move, once a move, and moves still playing go on in the new seat's eyes);
  the game's table as a snippet), ping.ts (PingMeter: the median round trip of the last polls of an online game, split into the network's share and the server's from `Server-Timing`;
  `TableSession.ping`), create.ts (createTable: any game's new table whose people all play here, from Partida local or a lesson's practice: in this browser, or on the server where that can't run;
  keeps the host token and seats this device's people), seatBots.ts (SeatBots: the client-side bots this browser plays at a card game's table: on their turn, the seat's own view with its token, the game's player picks and sends the move;
  truco's bots have their own route, $lib/bots/host), roster.ts (a game's rated bots for its setup menus: server levels (`level:<l>`) and browser bots (`bot:<name>`) by Elo in tier groups), NextGame.svelte (where to go from a finished game: its room, or a new one), TableMenu.svelte (☰ for any game's table: Cómo jugar (the game's `guide` and reglamento, lib/guide) in a panel drawn in the page's body, so nothing on the table covers it, sound and language, the bug report, forfeit / end the game, leave to the game's home;
  truco's GameTable has its own)
