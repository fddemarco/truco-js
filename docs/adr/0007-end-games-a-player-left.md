# 0007. End a game 30 seconds after a player leaves

- **Status:** Accepted
- **Date:** 2026-12-21
- **Pull request:** #89

## Context

A game had no end other than its rules. When a player closed the table, the rest waited for a move that never came, and the only way on was the host freeing the seat for someone else. The game stayed open until it was swept, and it counted against its creator's three open games (0002).

The API is stateless (nothing runs between requests), presence comes from polls, and a hidden tab doesn't poll. So the server can't tell a player who quit from one who switched apps for a minute, and a deadline can only pass when somebody's request finds it passed.

## Decision

A game can end before its rules end it. The platform (`TableGame.ended`) does it the same way for every game, and the view says why (`forfeit`, `away` or `host`), who and which seats win:

- **Forfeit:** `POST /api/games/{id}/forfeit` with the seat's token ends the game now.
- **A player leaves:** the others wait 30 s for them (`Seat.forfeit_at`, in the view), then the game ends. The app says it at once when the table is closed (`POST /api/games/{id}/leave`, sent with `keepalive`). A player who just stops polling is noticed after the 20 s of presence, and the 30 s start then. Any request of theirs stops the wait.
- **The host ends it:** `POST /api/games/{id}/end` with the host's token. Nobody wins.

The leaver's side loses. The winner is the only other side left; with several left (three playing each for themselves) nobody wins.

The wait only runs while another person is at the table. With everyone gone, or one person against bots, the game stays as it was and the link still brings them back. A seat the host freed has no countdown: the host chose to wait for someone else. A player already eliminated may leave.

Deadlines are checked on every request (`check_away`, called by `registry.run`) and are part of `wake_at` (0003). Offline games have the forfeit and the host's end, and no countdown.

## Options considered

- **End the game for everyone** (chosen): what was asked for, the same in every game, and it needs no bot able to take over.
- **A bot takes the seat and the game goes on:** kinder to a 3 v 3 table, but the bot would play the leaver's private hand, interactive truco has declarations and signals a bot plays poorly, and tournaments can't allow it. It could be added later in place of the end.
- **30 s from the last time the player was seen, with no presence margin:** faster by 20 s, but a few slow polls would show a countdown to a table where everyone is playing.
- **Only when the leaver has the turn:** the table would wait for a player known to be gone until their turn came.
- **A scheduled job for the deadline:** not needed. Whoever waits is polling, so their request finds the deadline passed, and with nobody polling there is nobody to tell.

## Consequences

- An abandoned game ends in 30 s when the table is closed and in about 50 s when the player's connection drops. It then stops counting as open.
- Switching to another app or tab for about 50 s loses the game, because a hidden tab doesn't poll.
- In team games one player leaving ends the game for all, their teammates included.
- Presence now decides results. Whoever changes how often clients send a full poll must keep it well under 20 s, or players at the table would start being counted out.
- A device playing several seats online sends their tokens in `X-Other-Seats`, so all of them count as present.
- Games stored before this load with nothing set, so there is no migration.
