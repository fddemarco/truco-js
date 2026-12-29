# The purchase brings the whole shop

- **Status:** Accepted
- **Date:** 2026-12-29

## Context

[Ignitro completo](2026-12-29-one-purchase-and-no-server.md), the one thing sold for money, brought the story without waits, a pet and two card backs.
That is little to show for US$4.99, and whoever paid still had to earn 30,400 fósforos for the rest of the shop.
What it brings can grow but never shrink, because people will have paid for it.

## Decision

- **It brings everything that is sold for fósforos:** the card backs, the pets, their clothes and the avatars' skins, besides the three things that only it brings and the story without waits.
- **It is a rule, not a list:** whatever has a price in fósforos comes with it (`brings` in `frontend/src/lib/shop/items.ts`), so a thing added later does too.
- **Nothing is written in the purse as bought.** The things are the player's while Google Play says that the purchase is, and what they had bought with fósforos stays theirs if the money is given back.
- **What is won by playing isn't in it:** the avatars and clothes of the story and the achievements. Changing the username again still costs fósforos.

## Options considered

- **A few more things.** Someone has to choose which, and each new thing opens the question again.
- **Fósforos with the purchase.** It is the same with one more step, and starts to sell fósforos, which was decided against.
- **Only what is in the shop today.** It needs a list of what each buyer was promised, and a buyer would find prices again after an update.

## Consequences

- Fósforos are of little use to whoever paid: only for another username. The achievements still pay them.
- A new thing sold for fósforos can't be sold again to those who paid. To sell something for money apart, give it a `product` of its own and no price in fósforos.
- If the accounts are turned on, the server doesn't need to know: it only counts what fósforos buy.
