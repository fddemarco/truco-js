# Matchsticks are sold in packs and won with achievements, and pay for waits and ranked games

- **Status:** Accepted. Built so far: the achievements pay, and winning doesn't. Nothing is sold for money yet. The packs, the ranked games and the season pass wait: [The app starts with no server, no login and one purchase](2026-12-29-one-purchase-and-no-server.md)
  What the waits cost is superseded by [Skipping a wait is expensive](2026-12-30-skipping-a-wait-is-expensive.md).
- **Date:** 2026-12-28

## Context

The app has to earn money, and one person looks after it.
Selling only permanent things for money ([the record](2026-12-24-money-buys-only-permanent-things.md)) needs no server, but each player pays once for each thing, and new income needs new things.
Ranked online play is planned, and it costs money to run.
The story makes players wait, and matchsticks skip the wait ([the record](2026-12-27-waits-are-skipped-with-matchsticks-never-money.md)). That record said the waits had to go before matchsticks were ever sold.

## Decision

- **Matchsticks are sold in packs, only through Google Play.**
- **Finishing or winning a game pays none. Truco's achievements do,** each level once ever (`prizeOf`, `frontend/src/lib/achievements/levels.ts`). Sharing the app and the stickers' gift pay as before.
- **The story's waits stay,** as in Clash of Clans, and matchsticks go on skipping them, bought or earned, at the same prices.
- **Entering a ranked online game costs matchsticks. It gives Elo and titles,** as in chess, and never matchsticks.
- **Rooms with friends are free,** and stay behind the `online` flag until everything is ready.
- **A season pass comes in the future, bought once per season,** with nothing that renews by itself: ranked games without paying to enter, the season's pet and skins, and extra matchsticks.
- **Nothing sold helps to win,** and matchsticks are never cashed out or passed between players.
- **No pack is sold before a server keeps the balance** and checks each purchase with Google, for players who sign in. How it keeps it is in [its own record](2026-12-28-players-sign-in-with-google-and-the-server-keeps-their-matchsticks.md). How purchases are checked will be in another, with its code.

## Options considered

- **Only permanent things for money,** as until now: the least to look after, but it leaves the online games with nothing to pay for them.
- **Selling matchsticks and taking the waits out:** nobody could pay to stop waiting, which is what makes people distrust a wait. Franco chose to keep them.
- **A subscription for online play:** it has to be renewed, cancelled and checked with Google every month, for a mode that nobody has tried yet.
- **Paying for each win, as until now:** offline games can't be checked, so a server would need a limit per day, and what is sold would also be endless for free. A level is paid once, so all that can be won is known.
- **Mercado Pago, or another payment besides Google Play's:** a second checkout, with its own refunds and taxes, and Google asks for its own billing for digital goods, with exceptions by country.

## Consequences

- A player can now pay real money, through matchsticks, to stop waiting. The longest wait costs 288. Longer waits or higher prices would be selling impatience: change them with care, since the players may be young.
- The waits go by the phone's clock, so whoever moves it still skips them for free.
- What matchsticks cost is now also a price in money: changing what an achievement pays, or what a thing costs, changes what a pack is worth.
- All the achievements together pay 23,050 matchsticks, about three quarters of what everything in the shop costs today. Whoever has won them all can only share the app, or buy.
- Only truco has achievements, so the app's other games pay nothing until they have theirs.
- The achievements' counts are now worth something, so they are sealed on the phone [as the purse is](2026-12-28-the-purse-is-sealed-until-a-server-keeps-it.md).
- A ranked game never gives matchsticks, or it would be a bet with something bought.
- An account, a public API and a paid hosting plan are needed before the first sale.
