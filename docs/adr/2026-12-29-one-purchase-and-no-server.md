# The app starts with no server, no login and one purchase

- **Status:** Accepted; [the site has no server either, and leaves out what is off](2026-12-30-without-online-play-nothing-needs-a-server.md); what the purchase brings was widened by [The purchase brings the whole shop](2026-12-29-the-purchase-brings-the-whole-shop.md)
- **Date:** 2026-12-29

## Context

The first release was waiting for [the players' server](2026-12-28-the-players-server-is-the-api-alone.md), because [everyone had to sign in](2026-12-28-everyone-signs-in-before-the-first-game.md), and that was there for [selling matchsticks](2026-12-28-matchsticks-are-sold-in-packs.md).
A server that serves a paid app costs US$20 a month (Vercel's free plan is for non-commercial use), and a login turns some people away before they have played.
Nobody knows yet whether the app will have players. A guess for its first year goes from nothing to a few hundred dollars.
The achievements pay 23,050 matchsticks and all that they buy cost 30,400, so those who play most would have little reason to buy a pack.

## Decision

- **Nobody signs in, and the app has no server.** The purse stays on the phone, sealed. There is nothing to pay each month until the app earns something.
- **One thing is sold for money, once: Ignitro full** (`ignitro_full`, about US$4.99). It takes the waits out of the story, and brings a pet and two card backs that matchsticks don't buy.
  Google Play is what knows who has it, and is asked each time the app opens, as [before](2026-12-24-money-buys-only-permanent-things.md).
- **No ads, and no matchsticks for money.** Packs, ranked games and the season pass wait until there are players who want them.
- **What is off isn't in the players' app, and stays in the repository.** While a feature is off in `published.json`, the user build swaps its files for empty stand-ins (`frontend/scripts/left-out.ts`), and Gradle leaves out Google's sign-in and its libraries.
  So far that is the accounts and the online rooms' page. The site and the developers' build have it all, and the tests go on trying it.

## Options considered

- **Packs of matchsticks first,** as planned. They need the server, the login and the check of each purchase before the first sale.
- **The login without anything to sell yet.** It costs players and money from the first day, to protect matchsticks that nobody can buy.
- **Hiding the code behind its flag, as until now.** Nothing of it would run, but it would be in the app, with Google's libraries, for anybody to find and for Google's review to ask about.
- **Deleting it.** It is built and tested, and may be needed soon.
- **Everything sold for money can also be earned,** as the older record says. Then the purchase would only save time, and those who play most would have nothing to buy.

## Consequences

- A new phone starts with no matchsticks won before, unless Android's backup brings them. What was bought with money comes back by itself, because Google knows it.
- Whoever changes the app can have Ignitro full without paying. It hurts nobody else, and checking it would take a server.
- A purchase gives the money back if Google does: the waits and the usual back return.
- `ignitro_full` and what it promises are for good: things can be added to it, never taken out.
- Turning the accounts on later has to decide what happens to the purses that phones have by then: the record that everyone signs in counted on there being none.
- **When to look at this again:** when the app has earned what a year of the server costs, about US$240, or when many players ask to play with friends.
