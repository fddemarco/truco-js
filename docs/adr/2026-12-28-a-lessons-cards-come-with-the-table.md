# A lesson's cards come with the table, and its bot knows them

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

In chapter 1 of the story the player plays Roca, who teaches the basics of truco with hands chosen for each lesson ([story-mode.md](../story-mode.md)).
It is a partido to 15 that has to reach match point whatever the player does, and that can't be won.
Until now every table shuffled its mazo, and a bot only knew its own cards.

## Decision

Truco's create request takes `deals`: the cards of each mano for both seats, who deals first, and the mano dealt at match point.
The table is an ordinary one after that: the same engine, the same view, the same moves.
The API refuses them anywhere but in a partido of one person against a bot, one against one and strict. They aren't in the options that a room keeps, so nobody can be sat at an online table with chosen cards.

Roca is a client-side bot of a family of its own (`lesson`), which finds the mano by its own cards and knows the player's from the lesson. It isn't in the roster, the lab doesn't rate it, and nobody can choose it.
A test plays every choice the player has, in every mano, on the sim.

## Options considered

- **A seed that happens to deal the right cards.** No change to the API, but nobody can read or edit a lesson written as a number, and a change to the shuffle would break them all.
- **A table drawn only for the lesson, without the engine.** The player would learn on something that isn't the table they play on later, and its rules would be a copy.
- **The champion's bot with fixed cards.** It can't promise a result: with the same cards it would sometimes lose, or win before the lessons are over.
- **Changing the cards or the score as the partido goes.** It would be cheating, and the player can see their own cards and count.

## Consequences

- A lesson is data: its cards and how Roca plays each mano are in one file of the frontend, and other lessons can use the same request.
- The bots' rule that nobody sees more than an `Observation` has one exception, and it is in the bot's own header.
- Changing a card, or which buttons are lit, can break the promise that every path ends at match point: the test says so.
- A game saved before this has no `deals`, and shuffles as always.
