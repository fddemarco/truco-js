# 0069 champion-clutch

2026-12-21

## Hypothesis

Never answering no quiero or going to the mazo when that alone hands the rival the partido (clutch, from a human win: a falta envido bluff at 29 that the champion refused) beats the champion over the pool by > 0% of partidos, and loses to no opponent.

## Command

```
pnpm lab eval champion-clutch --vs champion --workers 3 --slug champion-clutch --hypothesis 'Never answering no quiero or going to the mazo when that alone hands the rival the partido (clutch, from a human win: a falta envido bluff at 29 that the champion refused) beats the champion over the pool by > 0% of partidos, and loses to no opponent.'
```

## Results

**champion-clutch vs champion: +0.2% +/- 0.0 (better)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1, target 30, 321.9 s. ms per decision: champion-clutch mean 0.0099, p50 0.0067, p95 0.0124; champion mean 0.0072, p50 0.0058, p95 0.0098.

| Opponent         | champion-clutch | champion       | Difference    |
| ---------------- | --------------- | -------------- | ------------- |
| rl-partido-nomem | 52.6% +/- 0.8   | 52.3% +/- 0.8  | +0.3% +/- 0.2 |
| pimc-cards       | 56.1% +/- 1.3   | 55.7% +/- 1.3  | +0.4% +/- 0.2 |
| odds2-pool-1     | 63.8% +/- 1.1   | 63.4% +/- 1.1  | +0.4% +/- 0.2 |
| odds-tuned-1     | 69.3% +/- 1.1   | 69.0% +/- 1.1  | +0.4% +/- 0.2 |
| smart-tuned-1    | 71.0% +/- 1.2   | 70.3% +/- 1.2  | +0.7% +/- 0.3 |
| scorekeeper      | 74.6% +/- 1.1   | 74.5% +/- 1.1  | +0.1% +/- 0.1 |
| derecho          | 76.6% +/- 1.1   | 76.3% +/- 1.1  | +0.3% +/- 0.2 |
| mirror           | 80.3% +/- 1.1   | 80.2% +/- 1.1  | +0.1% +/- 0.1 |
| trampero         | 81.2% +/- 1.1   | 80.9% +/- 1.1  | +0.3% +/- 0.2 |
| mentiroso        | 83.5% +/- 1.0   | 83.2% +/- 1.0  | +0.3% +/- 0.2 |
| sheriff          | 85.9% +/- 1.0   | 85.9% +/- 1.0  | +0.1% +/- 0.1 |
| calculista       | 86.5% +/- 1.0   | 86.5% +/- 1.0  | +0.0% +/- 0.0 |
| caller           | 87.1% +/- 1.0   | 86.9% +/- 1.0  | +0.1% +/- 0.1 |
| shover           | 88.4% +/- 0.9   | 88.2% +/- 0.9  | +0.2% +/- 0.1 |
| maniac           | 91.0% +/- 0.9   | 90.5% +/- 0.9  | +0.4% +/- 0.2 |
| camaleon         | 92.7% +/- 0.8   | 92.3% +/- 0.8  | +0.4% +/- 0.2 |
| ahorrativo       | 94.1% +/- 0.7   | 94.1% +/- 0.7  | 0.0% +/- 0.0  |
| envidioso        | 94.4% +/- 0.7   | 94.4% +/- 0.7  | +0.0% +/- 0.0 |
| prolijo          | 95.3% +/- 0.6   | 95.3% +/- 0.6  | +0.0% +/- 0.0 |
| random           | 96.6% +/- 0.6   | 96.5% +/- 0.6  | +0.1% +/- 0.1 |
| cauteloso        | 100.0% +/- 0.0  | 100.0% +/- 0.0 | 0.0% +/- 0.0  |
| pool             | 81.9% +/- 0.5   | 81.7% +/- 0.5  | +0.2% +/- 0.0 |

## Verdict

Verdict: keep

+0.2% +/- 0.0 of partidos over the pool (2,000 pairs per opponent), better or level against all 21 opponents, p95 0.012 ms. It only removes refusals that lose the partido on the spot, so it can't be exploited; it goes on every RL champion from now on.
