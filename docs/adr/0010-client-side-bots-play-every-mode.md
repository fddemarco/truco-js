# 0010. Client-side bots play every mode, with a server bot behind each

- **Status:** Accepted
- **Date:** 2026-12-22
- **Pull request:** #93

## Context

The strongest bots run in the host's browser, on a TypeScript port of the strict engine: one against one (a pica-pica duel) or a full table hand with partners. The server refused them in the interactive rules, in formats that mix full tables and pica-pica, and in Party mode. Those tables got the classic server bots, so the champion was missing from most of the game.

The project owner's requirement: the champion plays every mode, and "champion" may mean a different bot in each.

## Decision

- **Any table seats a client-side bot.** The server refuses none.
- **The champion is each mode's own.** The team champion plays the full tables and the one against one champion plays the duels, in the same seat and the same hand if needed. Other team bots play duels in their own style.
- **The server's bot stands behind each of them** and plays only what the browser's can't:
  - What the strict sims don't know at all: declaring the envido, a pardon, an objection, a Party mode reaction, and whether to use a power.
  - Hands the sims would misjudge: a changed hierarchy, tally or way to win, four cards, a fake or hidden card.
  - A hand the browser can't replay (a call out of turn, a card moved by a power): it sends `action: null` and the server's bot plays that move.
- **The host's browser learns nothing extra.** In a hand with a fake or hidden card, the bot's state carries no cards and no moves.

## Options considered

- **Port the interactive rules and all 31 modifiers to the TypeScript sim:** the champion would answer everything itself, but every rule would live in two engines and need golden games, and the champion wasn't trained on any of it.
- **Keep the classic bots in those modes:** no work, and not what was asked.
- **A server bot behind each client-side bot** (chosen): the champion plays most moves, and a new rule or modifier works the day it is added.

## Consequences

- In test matches against the real server the browser answered 95% or more of the moves in every mode; the rest were the server bot's.
- The Elo ratings are still measured in the strict rules only. In the interactive rules and Party mode they are a guide.
- The champion doesn't know what a modifier makes a call worth, and it doesn't use what a spy or face-up cards show.
- A new modifier that changes how cards, tallies or rounds are judged must do it through the `rank`, `tally` or `hand_winner` hooks, or `HandParty.by_the_book` won't notice and the champion will misjudge the hand.
- A bot name the browser no longer knows doesn't stall a table: the server's bot plays the seat.
- Escoba and chinchón still refuse client-side bots in Party mode.
