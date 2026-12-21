# 0004. Rate limit the API and challenge bots at Vercel's edge

- **Status:** Accepted
- **Date:** 2026-12-21
- **Pull request:** see the index

## Context

Polls and moves had no rate limit. One script looping on a game could spend the month's free quotas (1,000,000 Vercel function calls, Neon's 100 CU-hours and 5 GB of transfer) and take the site down until the next month. A limit in the app's own code would still start the function and write a counter to the database on every request, which spends the very quotas it is meant to protect. Bot traffic was also about half of all requests, even behind the password.

## Decision

Use the Vercel Firewall, which runs before the function:

- One custom rule rate limits every path starting with `/api/` to 600 requests a minute per IP (fixed window), answering 429. A player's browser polls once a second, so this leaves room for a whole table on one network.
- Bot Protection is on in Challenge mode, and the AI Bots ruleset is on.

The settings live only in the Vercel dashboard. [deployment.md](../deployment.md) section 7 records them, and must be updated when they change. The app's own limits (game creation, password attempts, 3 open games per address) stay as they are.

## Options considered

- **A per-address limit in the app's code:** every refused request still costs a function call and a database write.
- **Vercel BotID:** its check, `checkBotId()`, runs only in a JavaScript server, so it would need a third service beside FastAPI. On Hobby it's only the Basic level, and it runs inside the function, so a refused bot has still used a call.
- **Attack Mode:** it challenges every visitor, and background `fetch` polls can't solve a challenge. It's kept as a switch for an attack in progress.
- **Firewall rate limit and Bot Protection** (chosen): refused requests cost no function call, no database work and no CDN quota, and both are free on Hobby.

## Consequences

- The action is 429, not Challenge or Deny: the table's polls can't solve a challenge, and it retries a failed poll on its next tick.
- People behind one IP (a club, a school) share the 600 a minute.
- Counters are kept per Vercel region, so traffic from several regions can exceed the limit.
- Scripts and `curl` against production are challenged. The API docs' examples run against a local server.
- Hobby allows 3 custom rules, only one of them a rate limit, so splitting limits by route (create, poll, move) would need Pro.
