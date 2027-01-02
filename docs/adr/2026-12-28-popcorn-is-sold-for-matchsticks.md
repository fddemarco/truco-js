# Popcorn is sold for matchsticks

- **Status:** Accepted. Supersedes one rule of [Money buys only permanent things](2026-12-24-money-buys-only-permanent-things.md): that nothing free before the shop is sold
- **Date:** 2026-12-28

## Context

Everyone had both mascots from the start: Nocturna by night and Popcorn by day.
The only pet to buy was one nobody knew, and the two that players see every day had nothing left to give.
The app isn't in Google Play yet, so no player loses anything they already had.

## Decision

- Whoever starts has Nocturna, by night and by day. Popcorn costs 1000 matchsticks, and isn't sold for money.
- Each skin of a pet costs 500, and is only for whoever has that pet.
- Where the shop is on, Popcorn doesn't visit the tables of a player who hasn't got him: Nocturna comes by day too. Where it is off, such as the website, both come as always.
- A new player starts with 200 matchsticks instead of 150, the price of a card deck.
- The rest of the older record stays: money never buys matchsticks, what is bought is forever, and nothing sold helps to win.

Nocturna and Popcorn are now two things of the shop (`pet-nocturna`, `pet-popcorn`). The id of the pair, `pet-home`, is retired and never used again.

## Options considered

- **Giving Popcorn to whoever already had a purse.** It is the fair thing for an app with players. This one only has testers, and it would be code to keep forever for nobody.
- **Selling him for money too.** He is the first goal of a new player, and is there to be reached by playing.
- **Letting him visit the tables of whoever hasn't got him.** It would advertise him, but a pet that comes anyway is not worth buying.

## Consequences

- With the 200 of the start, he is 16 to 27 wins of a full-length game away (30 matchsticks each, and 20 more for the first of the day), or fewer with the 500 of the stickers.
- Someone who tried the app before finds Nocturna at home, and Popcorn in the shop. A skin of his that they bought is still theirs, once they have him.
- Once the app is published, taking away something that players have needs a way to leave it to them.
