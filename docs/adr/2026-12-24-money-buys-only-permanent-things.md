# Money buys only permanent things, and never matchsticks

- **Status:** Accepted. That money buys only permanent things, that matchsticks are never sold, and that playing pays them, is superseded by [Matchsticks are sold in packs](2026-12-28-matchsticks-are-sold-in-packs.md). That matchsticks are only earned by playing is superseded by [Sharing the app pays matchsticks](2026-12-27-sharing-pays-not-installing.md) and [The chat stickers are files of the app](2026-12-27-stickers-are-files-of-the-app.md). That nothing free before the shop is sold is superseded, for one pet, by [Popcorn is sold for matchsticks](2026-12-28-popcorn-is-sold-for-matchsticks.md). Nothing is sold for money since 2026-12-28, when its one thing, a pet, [was taken out](../ui-decisions/2026-12-28-nocturna-pharaoh-and-no-tiburcio.md): the rule holds for the next one. That everything sold for money can also be had by playing is superseded by [The app starts with no server, no login and one purchase](2026-12-29-one-purchase-and-no-server.md)
- **Date:** 2026-12-24

## Context

The app has to earn money, from players who may be young.
Google Play allows digital goods only through its own billing, keeps 15% of the first million dollars a year, and gives the money back after three days for a purchase the app doesn't acknowledge.

## Decision

- Money buys things that stay forever (one-time products): first, a new pet. Everything sold for money can also be had by playing.
- Matchsticks, the currency of the shop, are only earned by playing. They are never sold.
- Nothing that was free before the shop is sold, and nothing sold helps to win.
- There is no server: the phone asks Google Play what it owns, and acknowledges purchases itself.

Each thing is a file in `frontend/src/lib/shop/items/`. Its `id` and its `product` never change.

## Options considered

- **Selling matchsticks.** It usually earns more, but it needs a trusted balance (a server), and it turns each price into a sum to work out.
- **Ads.** Simple, but they need a connection, consent and trackers, and pay little for few players.
- **Selling the app.** Few would try it.
- **Checking each purchase on a server.** It stops forged purchases, which here would only get a pet on the forger's phone.

## Consequences

- A player pays once for each thing, so new income needs new things to sell or new players.
- A refund takes the thing back the next time the app asks.
- A payment in cash arrives later: the shop says it is pending, and gives the thing when it is paid.
- Each product has to exist in Play Console, with the same id, before it can be bought (`docs/android.md`).
