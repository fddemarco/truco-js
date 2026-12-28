# Fósforos are sold in packs, and pay for waits and ranked games

- **Status:** Accepted, not built yet. Until it is, nothing is sold for money
- **Date:** 2026-12-28

## Context

The app has to earn money, and one person looks after it.
Selling only permanent things for money ([the record](2026-12-24-money-buys-only-permanent-things.md)) needs no server, but each player pays once for each thing, and new income needs new things.
Ranked online play is planned, and it costs money to run.
The story makes players wait, and fósforos skip the wait ([the record](2026-12-27-waits-are-skipped-with-fosforos-never-money.md)). That record said the waits had to go before fósforos were ever sold.

## Decision

- **Fósforos are sold in packs, only through Google Play.** They are also still earned by playing.
- **The story's waits stay,** as in Clash of Clans, and fósforos go on skipping them, bought or earned, at the same prices.
- **Entering a ranked online game costs fósforos.**
- **A season pass comes in the future:** ranked games without paying to enter, the season's pet and skins, and extra fósforos.
- **Nothing sold helps to win,** and fósforos are never cashed out or passed between players.
- **No pack is sold before a server keeps the balance** and checks each purchase with Google, for players who sign in. How it does it gets its own record, with its code.

## Options considered

- **Only permanent things for money,** as until now: the least to look after, but it leaves the online games with nothing to pay for them.
- **Selling fósforos and taking the waits out:** nobody could pay to stop waiting, which is what makes people distrust a wait. Franco chose to keep them.
- **A subscription for online play:** it has to be renewed, cancelled and checked with Google every month, for a mode that nobody has tried yet.
- **Mercado Pago, or another payment besides Google Play's:** a second checkout, with its own refunds and taxes, and Google asks for its own billing for digital goods, with exceptions by country.

## Consequences

- A player can now pay real money, through fósforos, to stop waiting. The longest wait costs 288. Longer waits or higher prices would be selling impatience: change them with care, since the players may be young.
- The waits go by the phone's clock, so whoever moves it still skips them for free.
- What fósforos cost is now also a price in money: changing what a game pays, or what a thing costs, changes what a pack is worth.
- If the winner of a ranked game took the loser's fósforos, it would be a bet with something bought. What a ranked game gives is decided with that mode.
- An account, a public API and a paid hosting plan are needed before the first sale.
