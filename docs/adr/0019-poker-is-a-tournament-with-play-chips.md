# 0019. Poker is a tournament whose chips live only inside the game

- **Status:** Superseded by [There is no poker](2027-01-01-there-is-no-poker.md)
- **Date:** 2026-12-22
- **Pull request:** #108

## Context

Poker is the first game of the app where players bet something with each other. A poker site usually keeps a balance per player, a cash table people join and leave, and sells or gives away chips. The app has no accounts ([ADR 0005](0005-open-the-app-without-a-password.md)), is open to anyone, and a finished game is deleted. In many places chips that can be bought, won and kept, even without cashing them, are treated as gambling.

The API is also stateless and pays for every request ([ADR 0008](0008-fewer-requests-per-table.md)): bots that think for a second, or a game that never ends, cost money.

## Decision

- **A game is a closed tournament.** Two to six players start with the same chips, the blinds go up every few hands, a player without chips is out, and the last one with chips wins. Nobody joins, leaves with chips or buys more.
- **The chips are play chips and belong to the game.** They are part of the game's stored state like truco's points. There is no balance, no table keeps them after the game, and nothing in the app buys, sells, transfers or gives them away. The setup, the lessons and the rules say so.
- **The server is the dealer.** The deck, the other players' cards and the bots' thinking stay on the server in an online game. The view of a seat carries only its own cards and those already shown, as in every other game here.
- **The bots think inside the request.** They estimate their chance of winning by dealing a fixed, small number of random boards (about a millisecond a move), against the hands the others may hold after how they bet. The strength of the starting hands comes from a table generated offline (`tools/poker/preflop.py`).
- **When no person is left, the game ends** and the bots are ranked by their chips.

## Options considered

- **A cash table with a balance per person:** what poker sites do. It needs accounts, a ledger that can't be forged, and a policy on gambling, for a game among friends.
- **A cash table with chips per game, bought again when they run out:** no ledger, but the game has no end or winner, and with nothing to lose people go all-in on every hand.
- **A tournament** (chosen): it has a start, an end and a winner as every other game of the app, and losing chips matters.
- **Fixed-limit betting:** a smaller choice for bots and beginners, but not the Texas Hold'em people know.
- **Bots in the browser, as truco's, escoba's and chinchón's:** cheaper for the server, but the host's browser would need a second engine in TypeScript. The server's are cheap enough. It can come later with the bot lab.

## Consequences

- No money, prizes or purchases can be added by turning on an option: keeping chips from one game to the next would need a new record that replaces this one.
- A room holds the players for the whole tournament. Someone who is out can watch until the end or leave.
- The length is limited by the blinds, not by a clock: against bots, about 30 hands with two players and 60 with six at the normal pace. The faster and slower paces change it.
- The bots' strength is limited by the request's time. In our tests `dificil` beat `normal` one against one in three of every four games. It doesn't learn how each person plays.
- A change to the bets, the blinds or the pots starts in the rules (`docs/reglamento-poker.md`, deleted with the game), whose numbers the engine and its tests cite.
