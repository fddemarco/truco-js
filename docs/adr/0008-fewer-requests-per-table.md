# 0008. Poll every 2 seconds, and one request per hosted bot move

- **Status:** Accepted
- **Date:** 2026-12-21
- **Pull request:** #88

## Context

Conditional polls ([0003](0003-conditional-polls.md)) made each poll cheap for the database, but every request is still a Vercel function call, and Hobby allows 1,000,000 a month. Measured in Chromium on strict games with two people on two devices, before this change:

- A device that hosts no bots sent 1.1 requests a second: its poll.
- The device that hosts the bots sent 2.4 a second in parejas (one every 0.4 s) and 6.8 in redonda. Each bot move cost three requests: read the bot's state, send the move, refresh the table. A partnered mano has dozens of bot moves, because each seña is one.
- The browser's log batches (`POST /api/logs`) went out every 2 s while anything was logged, and hosted bots log every move.

## Decision

- The table polls 2 s after the server's last answer, a move's answer included. Chancho va keeps 1 s, because everyone plays at once and a race lasts 5 s (V6.3).
- The first poll 5 s after a full one is full too (`FULL_POLL_MS`), so one in three: every 6 s. A presence stamp is saved once it moved 3 s (it was 5 s), so each of those is saved. A seat still shows as away 20 s after it was last seen.
- `POST /api/games/{id}/bot` takes `then`, the tokens of the host's other bots. When the turn passes to one of them, the answer carries its state in `next`, so the host doesn't ask for it.
- The host's table refreshes once per run of bot moves, and during the run only when it has nothing left to play.
- Log batches go out every 10 s. Errors and a closing page still send at once.

## Options considered

- **Only double the interval:** it halves what people cost, but leaves the host's three requests per bot move, which is most of the traffic at a table with bots.
- **Poll at a different rate by turn** (slower on your own turn): it saves a little more, but in interactive mode anyone may speak at any time, so the table would feel uneven.
- **Send a whole run of bot moves in one request:** the browser would need every bot's state after each move, so it would have to run the server's referee itself.
- **Push instead of polling:** still ruled out for the reasons in 0003.

## Consequences

- A table of people makes half the calls, about 92 hours of a full 3 v 3 table a month instead of 46. A hosted bot move costs between one and two requests instead of three.
- Another person's move shows up to 2 s after it is made, 1 s on average (it was 1 s and half a second). The deal is still on time, because it has its own request.
- A seña is shown late if it ended up to 3 s before it was first seen (`LATE_MS`, it was 2 s), so one made between two polls isn't lost. `LATE_MS` must stay above `POLL_MS`.
- A visible tab's saved stamp is 6 s old at most on an idle table, 9 s when a poll came just after a move, and 11 s if a poll is lost as well. Whatever acts on presence (`ONLINE_MS`, 20 s) must stay above that.
- The numbers for polling in 0003 and 0004 are the old ones. Their decisions stand.
