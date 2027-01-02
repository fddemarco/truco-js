# One-player games have achievements, and the release has only its own games

- **Status:** Accepted
- **Date:** 2027-01-01

## Context

Achievements were counted from a table's view, so a one-player game ([0013](0013-one-player-games-run-in-the-browser.md)) couldn't have them, and their page was truco's.
Four more games have them now, and none of the four is in the first release.
Google Play shares 2,000 points among all the games, and truco uses 1,560.

## Decision

- `award.ts` counts in one place, called by `awardFor` with a table's view and by `awardSolo` with a one-player game as it ended.
- The page is one route, `/[game]/achievements`, of any game with an `achievements.ts`.
- A game with few achievements is `small`: in Google Play its levels are worth 5 points and its feats 10. The file for Play Console has only the games that `published.json` says are ready.
- They pay matchsticks as truco's do: 1,020 each game, 4,080 the four.
- The developers' app has every game, whatever is published: it is where they are tried on a phone before they are released.

## Options considered

- **A table's view made up for a one-player game.** It would have seats, a turn and a step that mean nothing.
- **Leave these games without matchsticks.** Then an achievement would be worth something in one game and nothing in the next.

## Consequences

- An achievement's `id` is for good once it is released, so the numbers of these four can still change until their game is.
- When a game is released, its rows have to be imported in Play Console ([android.md](../android.md)).
