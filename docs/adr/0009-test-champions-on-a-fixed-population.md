# 0009. New champions are tested on a fixed population, not on newly trained exploiters

- **Status:** Accepted
- **Date:** 2026-12-21
- **Pull request:** #91

## Context

[0006](0006-reward-decisions-and-gate-promotions.md) promotes a champion only if hunters (bots trained only to beat one other bot) trained in the same cycle win no more against it than against the old one. That made the loop too slow to use.

- A cycle took about 35 minutes. Training four hunters was about 23 of them, for one promotion so far.
- All training ran on one of the machine's 4 cores.
- The first cycle also trained the candidate against earlier hunters. It learned to beat those four and lost to nearly everyone else (note 0096).

## Decision

- **The loop trains no hunters.** A candidate must beat the champion over the pool on deals neither has seen, and the saved exploiter that beats it most must win no more than the one that beats the champion most.
- **The saved exploiters are only a test** (`EXPLOITERS` in `lab/catalog.ts`). No bot trains against them, or they would stop telling anything.
- **The population grows by hand.** A hunter trained when someone wants a deeper check joins the list.
- **Training runs on 4 threads** (`lab/crew.ts`). The number is fixed, so the same command gives the same bot on any machine.

## Options considered

- **Hunters every cycle, on every core:** finds a candidate's own holes, but more than doubles the cycle.
- **Hunters only when a candidate is about to be promoted:** the same check for about 3 more minutes, only in cycles that find a better bot. The first one to add back if promotions turn out easy to beat.
- **Only the pool's average, no exploiters:** the fastest, but one large hole barely moves an average over 24 rivals.

## Consequences

- A cycle takes 3 min 29 s on 4 cores (note 0097).
- The check sees only holes that a saved exploiter knows. The first candidate it passed (+1.3% ±0.2 over the pool) loses 85.3% to a hunter trained against it, against 78.5% for the champion. It wasn't promoted, and that hunter is now in the population.
- A person's review of the pull request is the last check before players meet a new champion.
