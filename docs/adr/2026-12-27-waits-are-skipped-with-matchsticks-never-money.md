# The story's waits are skipped with matchsticks, never with money

- **Status:** Accepted. That money never skips a wait, not even through matchsticks, and that the waits have to go if matchsticks are sold, is superseded by [Matchsticks are sold in packs](2026-12-28-matchsticks-are-sold-in-packs.md). Money ends them all at once: [The app starts with no server, no login and one purchase](2026-12-29-one-purchase-and-no-server.md)
  What a minute costs is superseded by [Skipping a wait is expensive](2026-12-30-skipping-a-wait-is-expensive.md).
- **Date:** 2026-12-27

## Context

The story mode gets trips between rivals and rests between leagues: minutes or hours in which the next match can't be played ([story-mode.md](../story-mode.md)).
A player can skip one by paying.
The shop already has two rules: money buys only permanent things, and matchsticks are only earned by playing ([the record](2026-12-24-money-buys-only-permanent-things.md)).
It is the first thing matchsticks buy that isn't kept, and the first time the app makes anybody wait.

## Decision

- A wait is skipped with matchsticks: so many for the time left, so the price falls as time goes by. A trip costs one for each minute, and a rest, which is hours, one for every five. Nothing else skips it, and money never does, not even through something else.
- The clock starts by itself when a match ends, and runs with the app closed.
- A wait only stops the story. Every other game, and truco outside the story, can be played meanwhile, and that is what earns matchsticks.
- Without the shop there are no matchsticks, so there are no waits either: they are on where the `shop` flag is.
- The time is the device's own, kept with the story. There is no server to ask.

## Options considered

- **Selling the skip, or matchsticks, for money.** It is what most games with waits do, and it earns more. It is also what makes people distrust a wait, the players may be young, and it would break the shop's two rules.
- **A fixed price for each trip.** Simpler to read, but paying full price for the last ten seconds feels like a mistake.
- **Waits with no way to skip them.** Then a wait is only a wall.
- **Waits on the site too, skipped for free.** A button to press for nothing.

## Consequences

- If matchsticks are ever sold, the waits have to go, or stop costing matchsticks, first.
- Whoever moves the phone's clock forward skips every wait. As with the rest of the story, it is nobody else's business. A clock moved back never makes a wait longer than it was.
- Matchsticks now leave the purse without giving anything to keep, so what things cost in the shop competes with the trips. The lengths are in `frontend/src/lib/story/tiers.ts` and the prices in `story.svelte.ts`, to change them if the shop stops selling.
