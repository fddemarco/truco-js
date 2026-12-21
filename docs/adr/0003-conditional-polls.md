# 0003. Conditional polls (ETag and 304) instead of push

- **Status:** Accepted
- **Date:** 2026-12-21
- **Pull request:** #80

## Context

The API is stateless on Vercel's functions, and each online player polls the table once a second. Every poll loaded the game's pickled state from Neon: 8 to 36 KB measured over a 3 v 3 mano. Neon's free plan allows 5 GB of transfer a month, which works out to about 10 hours of a full 3 v 3 table. Vercel Hobby allows 1,000,000 function calls a month, about 46 such table-hours. Most polls return a table that hasn't changed.

## Decision

Polls are HTTP conditional requests:

- `GET /api/games/{id}` returns an `ETag` made of the game's `view_rev` and a hash of the seat token, `look` and `since`.
- The client sends the tag back as `If-None-Match`.
- The row keeps `view_rev`, bumped by every save a viewer would see. Presence alone doesn't bump it.
- The row also keeps `wake_at`, the table's next moment of its own (`TableGame.wake_at()`): a deal, the lobby deadline, or chancho's bot hands.
- When the tag matches before `wake_at`, the server reads only those two columns and answers an empty 304.
- The browser sends the tag only for 4 s after each full poll, because a 304 doesn't mark the seat as seen. A seat shows as away 20 s after it was last seen.

## Options considered

- **Conditional requests** (chosen): the standard HTTP mechanism for cheap polling. [GitHub's API](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api) and [GitLab](https://docs.gitlab.com/development/polling/) both recommend it. GitLab keeps its tags in Redis; we keep them on the row, so no new service is needed.
- **WebSockets or server-sent events:** Vercel functions can hold WebSockets with Fluid compute, but each connection is pinned to one instance. Players on different instances would need a shared pub/sub service (Redis or a hosted realtime provider), and a stream keeps a function running for the whole game. Real push means adding such a service, or moving to an always-on server.
- **Peer to peer (the host's browser as the referee over WebRTC):** the engine already runs in the browser, but the game would end when the host's phone locks or the host leaves. The host would also hold every player's cards, which rules it out for tournaments, and some networks need a paid relay server.
- **A client-sent version number, without HTTP semantics:** it's the same idea, but nonstandard. The ETag form gets the same savings and is what clients and proxies already understand.

## Consequences

- An unchanged poll reads a few bytes instead of the whole table. Neon transfer drops by roughly three quarters.
- Every poll still counts as a Vercel function call, so call volume is now the first quota to run out (about 46 hours of a full 3 v 3 table a month).
- Any new way a table can change by the clock must be added to `wake_at`. Otherwise clients would get 304s while the table should have moved.
- Rows from before migration 0005 have `view_rev` 0 and always load.
- Whether Vercel passes `If-None-Match` through and returns the 304 still has to be checked on a deployment (the browser's network tab shows it).
