# A bot's signal waits for the person it is for

- **Status:** Accepted
- **Date:** 2026-12-27

## Context

Signals are seen face to face (14.4), so the table has a focus: the player across that your camera is on. That works between people, who can look at each other and agree on when. It never worked with bots:

- In strict mode a bot's signal was a move that the engine resolved by chance (a partner notices 80%, a rival 15%). The person only got a line of text in the moves, never a face, and one in five of their partner's was lost.
- In interactive mode bots made none at all, because the engine only takes timed signals there, and a bot has no way to time one or to see one.
- A bot plays its card within the same second as its signal, so showing it live would need the person to be looking at the right face at the right moment.

## Decision

Chance keeps settling who notices a signal when a bot is on either end of it, and the person's focus settles when they see it.

- The engine knows which seats are people (`Contest.people`, `PicaPicaHand.seat_people`, set at the deal). In both modes, a person across always notices a partner's signal made as a move. A rival still catches it by `signal_leak_q`, person or bot, and bots notice as before.
- In interactive mode, a client-side bot makes signals on its turn of a full table hand (`Contest.bot_signals`, `bot_signal`), up to `signals_per_turn`, with the sim's codes through `POST /{id}/bot`. They are no move of the game: no event and no step. A person's timed signal is also noticed by the bots across, by the same chances.
- `signals_seen` in a view is therefore what a seat has noticed, in both modes. The client keeps each one until the viewer looks at who made it, and shows it then (`lib/signals/waiting.ts`). The game never waits for it, and it is dropped once its card is played.
- Between people nothing changes in interactive mode: a timed signal is seen live, only by who is looking (`signals`, `looks`).

## Options considered

- **No focus at all.** Every signal in view. Simplest, but in a game with people it takes away the reason to hide a signal, and the look is what the interactive mode is about.
- **Focus only when two people play.** Two tables that behave differently for the same reason, and with bots there would be nothing to look for.
- **The server holds the signal and starts it when a request's `look` reaches the bot.** It would keep the signal off the client until it is seen. It needs a write for each look, a clock in the engine's state, and the 0.3 s would depend on the time between two polls.
- **Timed signals for bots, live like a person's.** The person would have to be looking at the bot in the second it plays.

## Consequences

- A person can rely on a bot partner's signals: they are never lost, only late.
- `signals_seen` reaches the browser before the player looks, so whoever reads the network's answers sees the signal early. It only tells them what their seat has noticed, as before.
- The bots' sims are unchanged: with no people at the table, the chances and the random draws are the same.
- Interactive bots play better than before with a partner, since the signals are part of what they were trained with.
- What was seen lives in the page. After a reload, the signals that still say something wait again.
