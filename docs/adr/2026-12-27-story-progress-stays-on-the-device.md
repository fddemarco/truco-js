# The story's progress stays on the device, and its rivals' partidos are played in the browser

- **Status:** Accepted
- **Date:** 2026-12-27

## Context

Truco gets a story mode: four leagues that open one after the other, each with a table of positions, a champion to beat and avatars to win ([story-mode.md](../story-mode.md)).
Somebody has to remember how far each player is, decide who won, and play the partidos between the rivals, so that the table is true.
The phone's app has no server and no accounts, and the API is stateless.

## Decision

The story is kept in `localStorage` (`frontend/src/lib/story/story.svelte.ts`), like the purse and the achievements.
A partido of the story is an ordinary game against a client-side bot. The table tells the story how it ended, and the API knows nothing about it.

The partidos between rivals are played by their own bots, on the TypeScript sim, in the player's browser. A league keeps a seed, so its results are the same however many times they are worked out, and closing the app halfway changes nothing.

What is read back is checked field by field, and a part that can't be read is dropped without losing the rest.

## Options considered

- **On the server, by player.** There are no accounts, and the app for phones has no server. It would survive a new phone, but only after building both.
- **Drawing the rivals' results from their Elo.** Less code to load, but the numbers would have to be kept in step with the bots. A whole league takes the bots less than a tenth of a second.
- **Playing every rival's partido when the league starts.** The player's own results don't depend on them, but whoever opens the storage, or the page's log, would know the end from the first day.

## Consequences

- Deleting the app or its data loses the story. Android's own backup usually brings it back.
- Someone who knows how can give themselves the Mundial. There is no ranking, so it is nobody else's business.
- An avatar won in the story is as safe as the story is: when avatars are locked behind it, the lock is on the device too.
- Changing a league's rivals, or how many partidos its matches have, can make a league being played unreadable: it then starts again, and the leagues won stay won. A tier's `id` never changes.
- A browser keeps only the last three offline games. A partido of the story left while three others are played is gone, and counts as lost.
