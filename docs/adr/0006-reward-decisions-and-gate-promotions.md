# 0006. Bots learn from what each decision is worth, and a champion is promoted only through gates

- **Status:** Accepted; its check with newly trained hunters is superseded by [0009](0009-test-champions-on-a-fixed-population.md)
- **Date:** 2026-12-21
- **Pull request:** #81

## Context

The champion is the bot players meet at the table, the source of the hints, and the starting point of every later bot, so what it is trained for and when it is replaced affects every strict pica-pica game.

- Until now each decision was rewarded with the partido's result: one signal for about 60 decisions, most of it the luck of the deal.
- Rewarding each mano by its change in the chance of winning the partido ended level with the champion (note 0085).
- A chance measured between equal players misprices risk. From 10-10 the champion wins 50% against itself and 86% against `maniac`, so a fair bet on the whole partido costs it a lot against a weaker rival.
- One check for weaknesses wasn't enough. A hunter (a bot trained only to beat another) won 66.6% against `rl-derecho-2-clutch`; a later one wins 95.9% by singing falta envido at every chance, and `faltero`, a rule bot that does only that, wins 90%.

## Decision

- **Reward decisions.** In training, half the learner's decisions are replayed with every legal move, on the same real cards, with both bots playing on. Each move is worth the chance of the partido when the mano ends, measured against that rival and measured again as the learner improves. A smaller reward across manos (`--credit 0.5`) stays, because replaying one mano can't see a trap that pays later.
- **Promote only through gates.** A new champion must beat the old one over the pool on deals neither has seen, clear of the error margin, and the best hunter found against it must win no more than the best one found against the old champion. Hunters and `faltero` stay in the pool.
- **The loop runs in the repository.** `pnpm lab improve` finds the champion's costliest decisions, trains on them, applies the gates and writes the promotion to `champions.json`. Players get the new champion when a person merges the pull request.

## Options considered

- **The partido's result** (before): unbiased, and it sees traps across manos, but it's very noisy.
- **Each mano's change in the chance of the partido** (note 0085): less noise, but it still pays a decision for its cards. +0.0% ±0.4.
- **Each decision, priced as if between equals** (notes 0086, 0088, 0089): +0.9% ±0.4 on fresh deals, but a hunter won 75.0% against it.
- **Each decision, priced against the actual rival** (chosen; note 0087): +3.4% ±0.3 on the training check. One run of each.
- **Training in production, on players' games:** the API is stateless and runs nothing between requests, and a promotion without review would reach players at once.

## Consequences

- Training needs the simulator to play each move out, which roughly doubles the time per partido.
- The chances against each rival have to be measured for every bot in the pool, so a slow bot makes training slow.
- A hunter's win rate is a floor: passing the gate means no worse hole was found, not that there is none.
- The replay uses the rival's real cards to price a move. The bot never sees them, in training or at the table.
- Results across notes aren't comparable when the pool changes. The first champion under this decision gains 0.7% ±0.4 over the bots it was checked on, and 7.6% ±0.4 when `faltero` and the hunters are included.
