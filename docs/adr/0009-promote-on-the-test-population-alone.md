# 0009. A new champion only has to beat the old one over the test population

- **Status:** Accepted
- **Date:** 2026-12-21
- **Pull request:** #91

## Context

[0006](0006-reward-decisions-and-gate-promotions.md) promotes a champion only if hunters (bots trained only to beat one other bot) win no more against it than against the old one. That made the loop too slow to use.

- A cycle took about 35 minutes, about 23 of them training four hunters.
- All training ran on one of the machine's 4 cores.
- Each cycle gains little, so many cheap cycles are worth more than a few careful ones.

## Decision

- **One gate:** a candidate is promoted if it beats the champion over the pool (24 rivals today, `falta-lover` and past champions included) on deals neither has seen, clear of the error margin.
- **No exploiter step,** in the loop or in a promotion by hand: no hunters are trained, and the saved ones aren't a requirement.
- **Training runs on 4 threads** (`lab/crew.ts`). The number is fixed, so the same command gives the same bot on any machine.

The rest of 0006 stands: decisions are rewarded by what they are worth, and the loop runs in the repository.

## Options considered

- **Hunters every cycle, on every core:** finds a candidate's own holes, but more than doubles the cycle.
- **Hunters only when a candidate is about to be promoted:** about 3 more minutes, only in cycles that find a better bot.
- **The saved hunters as a fixed test:** about 20 seconds, but it only sees holes already found. It passed the candidate below.

## Consequences

- A cycle takes about 3.5 minutes on 4 cores, 3 min 29 s with the fixed test of saved hunters (note 0097).
- A new champion can be easier to exploit than the old one, and nothing reports it. `rl-improve-0097` gains 1.3% ±0.2 over the pool, which passes this gate, and a hunter trained against it wins 85.3%, against 78.5% for the best one against the champion.
- One large hole barely moves an average over 24 rivals. If players find one, a rule bot that plays it joins the pool, as `falta-lover` did.
- A person's review of the pull request is the last check before players meet a new champion.
