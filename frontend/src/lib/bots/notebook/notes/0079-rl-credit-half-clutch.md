# 0079 rl-credit-half-clutch

2026-12-21

## Hypothesis

rl-credit-half (note 0077) with clutch beats rl-heater-clutch's +0.6% over the pool against the champion on the same fresh deals (note 0075), and holds its +4.0% against heater.

## Command

```
pnpm lab eval rl-credit-half-clutch --vs champion --workers 3 --slug rl-credit-half-clutch --hypothesis 'rl-credit-half (note 0077) with clutch beats rl-heater-clutch'\''s +0.6% over the pool against the champion on the same fresh deals (note 0075), and holds its +4.0% against heater.'
```

## Results

**rl-credit-half-clutch vs champion: +0.6% +/- 0.3 (better)**, matches won, paired over the pool

2,000 duplicate match pairs per opponent, seed 1, target 30, 266.0 s. ms per decision: rl-credit-half-clutch mean 0.0108, p50 0.0084, p95 0.0157; champion mean 0.0141, p50 0.0096, p95 0.0160.

| Opponent       | rl-credit-half-clutch | champion       | Difference    |
| -------------- | --------------------- | -------------- | ------------- |
| rl-maniac2-mem | 57.6% +/- 1.0         | 54.4% +/- 0.8  | +3.3% +/- 1.0 |
| rl-match-nomem | 58.8% +/- 1.0         | 55.1% +/- 0.9  | +3.7% +/- 1.0 |
| pimc-cards     | 62.2% +/- 1.2         | 58.8% +/- 1.3  | +3.4% +/- 1.1 |
| odds2-pool-1   | 67.3% +/- 1.1         | 66.6% +/- 1.1  | +0.7% +/- 1.0 |
| odds-tuned-1   | 73.3% +/- 1.1         | 72.0% +/- 1.1  | +1.2% +/- 0.9 |
| heater         | 73.7% +/- 1.2         | 68.7% +/- 1.2  | +5.0% +/- 1.1 |
| scorekeeper    | 78.6% +/- 1.1         | 77.0% +/- 1.1  | +1.7% +/- 0.9 |
| straight       | 79.6% +/- 1.1         | 78.0% +/- 1.1  | +1.5% +/- 1.1 |
| trapper        | 81.1% +/- 1.1         | 82.0% +/- 1.1  | -0.9% +/- 1.0 |
| mirror         | 84.9% +/- 1.0         | 82.7% +/- 1.1  | +2.2% +/- 0.9 |
| sheriff        | 85.6% +/- 1.0         | 86.5% +/- 1.0  | -0.9% +/- 0.8 |
| reckoner       | 85.8% +/- 1.0         | 88.7% +/- 0.9  | -2.9% +/- 0.7 |
| bluffer        | 87.1% +/- 1.0         | 84.4% +/- 1.0  | +2.7% +/- 1.0 |
| caller         | 87.5% +/- 1.0         | 87.5% +/- 1.0  | +0.1% +/- 0.9 |
| shover         | 87.8% +/- 0.9         | 89.1% +/- 0.9  | -1.3% +/- 0.9 |
| thrifty        | 90.7% +/- 0.9         | 94.8% +/- 0.7  | -4.0% +/- 0.7 |
| chameleon      | 91.7% +/- 0.8         | 91.7% +/- 0.8  | 0.0% +/- 0.8  |
| tidy           | 92.2% +/- 0.8         | 95.9% +/- 0.6  | -3.6% +/- 0.7 |
| maniac         | 92.6% +/- 0.8         | 90.2% +/- 0.9  | +2.4% +/- 0.9 |
| envido lover   | 93.4% +/- 0.7         | 94.5% +/- 0.7  | -1.1% +/- 0.8 |
| random         | 96.2% +/- 0.6         | 97.0% +/- 0.5  | -0.8% +/- 0.6 |
| cautious       | 100.0% +/- 0.0        | 100.0% +/- 0.0 | 0.0% +/- 0.0  |
| pool           | 82.2% +/- 0.5         | 81.6% +/- 0.4  | +0.6% +/- 0.3 |

## Verdict

Verdict: iterate

+0.6% +/- 0.3 over the pool, the same as rl-heater-clutch (note 0075), and +5.0% +/- 1.1 against heater (68.7% to 73.7%). It loses 4.0% to 2.9% against thrifty, tidy and reckoner. Exploitability in note 0080.
