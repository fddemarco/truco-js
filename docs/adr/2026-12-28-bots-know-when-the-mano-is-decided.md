# No bot bets on a mano it has lost, nor folds one it has won

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

- The team champion sang about one truco per partido that it had already lost, because its training rivals folded manos they were winning (note 0123 of the bots' notebook). Weaker bots do worse, some of them on purpose.
- The owner's rule: no bot raises when the card it has to beat can't be beaten, and none folds a mano it is guaranteed to win. The result is decided, so it makes no sense at any level.

## Decision

One rule for every bot that runs in the browser, in `bots/decided.ts`. It acts on the legal moves a bot is told (`observeTeam`, and `observe` one against one), so a move that makes no sense is never offered:

- **Lost, by what everybody at the table can see:** the cards played, the rondas won and the pardas. No truco, retruco or vale cuatro, and no quiero to one unless saying no would end the partido. A teammate still to play may hold any card nobody has played.
- **Won, by what the bot itself knows:** no "no quiero" to a truco, and no mazo.
- **An envido that no hand can beat:** no "no quiero" to it.

## Options considered

- **Lost by what the bot knows.** It would also take away the bluff with a losing card when the rivals can't know, which is truco, and which pays (note 0111).
- **Only train it away.** The retrained nets almost never do it, but rule bots, weaker levels and random moves still would.
- **A filter where the table asks for the move.** The lab would measure bots that nobody plays against.

## Consequences

- The lab's bots follow it too, so a run of an old note may differ a little today.
- Whoever writes a bot must answer with a legal move from the observation: quiero or no quiero may not be there.
- The server's own bots have the same rule in Python (`app/bots/decided.py`), whatever their settings. Not in Modo Fiesta, where a power can still turn a mano over.
