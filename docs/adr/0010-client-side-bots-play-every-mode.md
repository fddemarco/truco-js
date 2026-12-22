# 0010. Client-side bots play every mode, with a server bot behind each

- **Status:** Accepted
- **Date:** 2026-12-22
- **Pull request:** #93

## Context

The strongest bots run in the host's browser, on a TypeScript port of the strict engine: one against one (a pica-pica duelo) or a mano redonda with partners. The server refused them in the interactive rules, in formats that mix redondas and pica-pica, and in Modo Fiesta. Those tables got the classic server bots, so the champion was missing from most of the game.

The project owner's requirement: the champion plays every mode, and "champion" may mean a different bot in each.

## Decision

- **Any table seats a client-side bot.** The server refuses none.
- **The champion is each mode's own.** The team champion plays the redondas and the one against one champion plays the duelos, in the same seat and the same mano if needed. Other team bots play duelos in their own style.
- **The server's bot stands behind each of them** and plays only what the browser's can't:
  - What the strict sims don't know at all: declaring the envido, a pardon, an objection, a Modo Fiesta reaction, and whether to use a power.
  - Manos the sims would misjudge: a changed hierarchy, tanto or way to win, four cards, a fake or hidden card.
  - A mano the browser can't replay (a canto out of turn, a card moved by a power): it sends `action: null` and the server's bot plays that move.
- **The host's browser learns nothing extra.** In a mano with a fake or hidden card, the bot's state carries no cards and no moves.

## Options considered

- **Port the interactive rules and all 31 modifiers to the TypeScript sim:** the champion would answer everything itself, but every rule would live in two engines and need golden games, and the champion wasn't trained on any of it.
- **Keep the classic bots in those modes:** no work, and not what was asked.
- **A server bot behind each client-side bot** (chosen): the champion plays most moves, and a new rule or modifier works the day it is added.

## Consequences

- In test partidos against the real server the browser answered 95% or more of the moves in every mode; the rest were the server bot's.
- The Elo ratings are still measured in the strict rules only. In the interactive rules and Modo Fiesta they are a guide.
- The champion doesn't know what a modifier makes a canto worth, and it doesn't use what a spy or face-up cards show.
- A new modifier that changes how cards, tantos or rondas are judged must do it through the `rank`, `tanto` or `hand_winner` hooks, or `ManoParty.by_the_book` won't notice and the champion will misjudge the mano.
- A bot name the browser no longer knows doesn't stall a table: the server's bot plays the seat.
- Escoba and chinchón still refuse client-side bots in Modo Fiesta.
