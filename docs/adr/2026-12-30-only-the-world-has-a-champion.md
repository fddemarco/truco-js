# Leagues are longer, and only the World has a champion

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

In truco's story every league was played the same way: each rival once, and then a series against its champion.
The series after the first three leagues was optional, and it was against someone the player had just met.
A league of one match per rival is also short, so luck decided much of it.
Franco asked for a format of its own for each part of the story.
A league is kept on the player's device, so changing how it is played reaches the ones that are halfway.

## Decision

- **Neighborhood and Provincial:** a double round robin, and no champion's series.
- **National:** one match against each rival, to the best of five, in that rival's version of truco. No champion's series.
- **World:** a double round robin where each match has a version of truco at random. Finishing first opens the series against Shark, to the best of ten, and winning it opens the secret match against Rock.
- The prizes of the series that are gone, Quarry, Notary and Barracuda, are won by finishing first in their league. Whoever had already won the league has them.
- The version of each match of the World comes from the league's seed, so it isn't stored, and closing the app doesn't draw another.
- **A league keeps the format it began with** (`legs` and `bestOf` of `League`). One from before goes on as it was, and has the new format when it is started again. A series halfway against a champion who no longer has one is dropped.

## Options considered

- **Giving the leagues halfway the new format.** A league already won would have matches to play again, and a match of the National won 2 to 0 would be open again.
- **Starting the leagues halfway over.** It throws away what the player has done, and nobody asked them.
- **Drawing the version when the match is dealt, and storing it.** The page couldn't say it before, and starting the match again could be used to draw another.
- **Two matches in a row against each rival.** It has fewer trips, but it is a best of two and not a double round robin: the table wouldn't turn around in the second half.

## Consequences

- Luck counts for less: a player as good as the national champion's bot finishes first in the Neighborhood 77% of the time (64% before), and in the World 14% (19% before). For one like Contador the World goes from 3% to 1%.
- There are more trips: 5, 7, 4 and 15 instead of 2, 3, 4 and 7. Those of a whole World are 15 hours, and not 7.
- Skipping every trip once costs 21,200 matchsticks instead of the 11,140 of [the record of the prices](2026-12-30-skipping-a-wait-is-expensive.md), which didn't change. With the rests it is 26,000, more than all the achievements pay (23,050).
- The bots' own matches in the World go by the rulebook, as in the National, because their sim has no flor.
