# 0002. Limit game creation: 3 open games per address, 5 minutes to fill a lobby

- **Status:** Accepted
- **Date:** 2026-12-21
- **Pull request:** #80

## Context

At most 500 unfinished games can exist at once, and an idle game lives 6 hours. One address could create 30 games every 10 minutes. So one script could fill the cap within hours and lock everyone out (503), even though the database itself was safe. Online games that nobody joins also sat in that count for 6 hours.

## Decision

- **Per address:** a game keeps its creator, a keyed hash of the address (the same hash the rate limits use). A create is refused with 429 when that address already has 3 games open. Open means unfinished and saved in the last 10 minutes, so an abandoned game stops counting soon. The row is written before it is counted, so parallel creates can't all pass.
- **Lobby deadline:** an online game must fill its seats within 5 minutes. The view carries `lobby_until`, and the lobby counts down to it. The first request after the deadline deletes the game and answers 404 `lobby_expired`. Everyone still in the lobby, the host included, is sent to the hub, which says why. The sweep deletes the ones nobody asks for.

## Options considered

- **A lower creation rate** (for example 10 an hour): it limits bursts, but not how many games stay open.
- **A captcha such as Cloudflare Turnstile on create:** it stops scripts, but adds a third-party service and friction for every player. It's still an option if abuse appears.
- **A per-address cap plus a lobby deadline** (chosen): it bounds what one address holds and frees abandoned lobbies quickly.

## Consequences

- People on one network (a club's Wi-Fi, a school) share an address, so they share the 3-game limit. A tournament with more tables on one network would hit it.
- Offline games never touch the server, so they're unaffected.
- Behind Vercel, the address is X-Forwarded-For's first hop (`TRUST_PROXY`).
