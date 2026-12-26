# 0005. Open the app to everyone, without a password

- **Status:** Superseded by [The website is private](2026-12-26-the-website-is-private.md)
- **Date:** 2026-12-21
- **Pull request:** #85

## Context

The deployed app sat behind one shared password (`ACCESS_PASSWORD`), because Vercel's free plan has none of its own. It was the only thing keeping strangers from using up the free quotas. Since then, game creation got limits ([0002](0002-limit-game-creation.md)), unchanged polls got cheap ([0003](0003-conditional-polls.md)), and Vercel's edge rate limits the API and challenges bots ([0004](0004-edge-rate-limit-and-bot-protection.md)).

## Decision

Remove the password: its routes (`/api/access`), its cookie, its screen and the `ACCESS_PASSWORD` variable. Anyone with the URL can play. The firewall and the app's own limits are the protection.

## Options considered

- **Keep the password:** the strongest protection, but every new player has to be given it.
- **Keep the code and unset the variable:** the gate could come back without a deploy of new code, but it leaves routes, a screen and tests that nothing uses. Attack Mode covers the emergency.
- **Accounts:** they would allow limits per person instead of per address, but nothing in the game needs them yet.
- **Remove it** (chosen).

## Consequences

- The free plans still cap use, at about 46 hours of a full 3 v 3 table a month (deployment.md section 7). Past that, the site stops for everyone, whether the traffic is abuse or just popularity.
- Vercel Hobby allows non-commercial use only.
- Only the production domain is open. Previews share its database, so they stay behind a Vercel login (Vercel Authentication, Standard Protection).
- Limits are per address, so many addresses together can still use up the quotas. The answers to that are Attack Mode, then blocking addresses.
- Bringing a gate back means reverting this pull request.
