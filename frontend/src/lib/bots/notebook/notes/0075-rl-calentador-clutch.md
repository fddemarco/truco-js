# 0075 rl-calentador-clutch

2026-12-21

## Hypothesis

rl-calentador (note 0072) with clutch beats the champion by >= 3% of partidos against calentador on a fresh seed, without losing over the pool.

## Command

```
pnpm lab eval rl-calentador-clutch --vs champion --workers 2 --slug rl-calentador-clutch --hypothesis 'rl-calentador (note 0072) with clutch beats the champion by >= 3% of partidos against calentador on a fresh seed, without losing over the pool.'
```

## Results

**rl-calentador-clutch vs champion: +0.6% +/- 0.2 (better)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1, target 30, 336.9 s. ms per decision: rl-calentador-clutch mean 0.0106, p50 0.0068, p95 0.0122; champion mean 0.0098, p50 0.0092, p95 0.0142.

| Opponent         | rl-calentador-clutch | champion       | Difference    |
| ---------------- | -------------------- | -------------- | ------------- |
| rl-maniac2-mem   | 56.0% +/- 0.9        | 54.4% +/- 0.8  | +1.6% +/- 0.8 |
| rl-partido-nomem | 57.3% +/- 0.9        | 55.1% +/- 0.9  | +2.2% +/- 0.8 |
| pimc-cards       | 59.9% +/- 1.3        | 58.8% +/- 1.3  | +1.1% +/- 0.8 |
| odds2-pool-1     | 67.2% +/- 1.1        | 66.6% +/- 1.1  | +0.6% +/- 0.8 |
| odds-tuned-1     | 72.7% +/- 1.1        | 72.0% +/- 1.1  | +0.6% +/- 0.7 |
| calentador       | 72.7% +/- 1.2        | 68.7% +/- 1.2  | +4.0% +/- 0.9 |
| scorekeeper      | 76.7% +/- 1.1        | 77.0% +/- 1.1  | -0.2% +/- 0.7 |
| derecho          | 79.4% +/- 1.1        | 78.0% +/- 1.1  | +1.4% +/- 0.7 |
| trampero         | 82.5% +/- 1.1        | 82.0% +/- 1.1  | +0.5% +/- 0.7 |
| mirror           | 83.4% +/- 1.1        | 82.7% +/- 1.1  | +0.8% +/- 0.7 |
| sheriff          | 86.4% +/- 1.0        | 86.5% +/- 1.0  | -0.1% +/- 0.5 |
| mentiroso        | 86.4% +/- 1.0        | 84.4% +/- 1.0  | +2.0% +/- 0.7 |
| calculista       | 88.1% +/- 0.9        | 88.7% +/- 0.9  | -0.5% +/- 0.5 |
| caller           | 88.2% +/- 0.9        | 87.5% +/- 1.0  | +0.8% +/- 0.5 |
| maniac           | 89.5% +/- 0.9        | 90.2% +/- 0.9  | -0.7% +/- 0.6 |
| shover           | 89.7% +/- 0.9        | 89.1% +/- 0.9  | +0.5% +/- 0.5 |
| camaleon         | 91.3% +/- 0.8        | 91.7% +/- 0.8  | -0.4% +/- 0.5 |
| ahorrativo       | 94.2% +/- 0.7        | 94.8% +/- 0.7  | -0.6% +/- 0.4 |
| envidioso        | 94.3% +/- 0.7        | 94.5% +/- 0.7  | -0.2% +/- 0.4 |
| prolijo          | 95.5% +/- 0.6        | 95.9% +/- 0.6  | -0.4% +/- 0.4 |
| random           | 96.8% +/- 0.5        | 97.0% +/- 0.5  | -0.3% +/- 0.4 |
| cauteloso        | 100.0% +/- 0.0       | 100.0% +/- 0.0 | 0.0% +/- 0.0  |
| pool             | 82.2% +/- 0.4        | 81.6% +/- 0.4  | +0.6% +/- 0.2 |

## Verdict

Verdict: keep

Confirmed: +4.0% +/- 0.9 against calentador (68.7% to 72.7%), +1.4% +/- 0.7 against derecho and +0.6% +/- 0.2 over the pool; maniac -0.7% +/- 0.6. Not promoted: its exploitability isn't measured, and notes 0076-0078 train from the same start with other rewards.
