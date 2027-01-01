# A card table of the kit

- **Status:** Accepted
- **Date:** 2027-01-01

## Context

Truco's table (`GameTable.svelte`) has layers of fixed places, a hand that plays with a tap or a drag, and cards that fly.
Every other card game drew its own page inside `TableShell`, and each had the same faults: the felt moved as lines of text came and went, the cards didn't travel and the buttons were small.
Escoba and chinchón (and conga, on chinchón's table) needed a new table now, and casita, chancho, canasta and burako will later.

## Decision

The table kit has a card table, `CardTable.svelte`, that a game fills with snippets: the score, a player's note, the felt, one line of prompt, one row of actions and the hand.

- It is a grid whose rows depend only on the screen, so nothing that happens in a game moves the felt or a button.
- `CardHand.svelte` is the player's hand: a tap, a drag to the felt and a drag along the hand. The cards overlap as much as the width asks.
- `flights.ts` and `Flights.svelte` are the cards in the air. The page names its places with `data-spot`, and each game's `flights.ts` is a pure function from a beat to the places that each card goes through.
- `Summary.svelte` is the end, filled by each game's `summary.ts`, on the `EndScreen.svelte` that truco uses too.

## Options considered

- **Make truco's table the shared one.** Its camera, its señas, its two layouts and its story lean on each other, and truco would gain nothing. What it has that others need was copied in shape, not in code: only the end screen is shared.
- **Fix each game's own table.** Less work for two games, and the same work again for each of the next four.
- **Fly the cards with Svelte's `crossfade`.** It pairs one element that leaves with one that comes, and a capture in escoba goes through a place in between, to a pile where the card isn't drawn.

## Consequences

- A new card game writes its rules' part of the table and nothing about layout.
- The kit still imports no game: `table.test.ts` checks it.
- The flights read where things are as the page changes, so a place without a `data-spot` is a card that appears without flying, never an error.
- Two players or six, the seats have the same height: with two there is room left over at the top.
