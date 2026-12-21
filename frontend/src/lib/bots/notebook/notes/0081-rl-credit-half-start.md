# 0081 rl-credit-half-start

2026-12-21

## Hypothesis

From random scores, rl-credit-half-clutch gains at least as much over the champion as from 0-0 (+0.6%, note 0079).

## Command

```
pnpm lab eval rl-credit-half-clutch --vs champion --metric start --workers 2 --slug rl-credit-half-start --hypothesis 'From random scores, rl-credit-half-clutch gains at least as much over the champion as from 0-0 (+0.6%, note 0079).'
```

## Results

**rl-credit-half-clutch vs champion: +0.9% +/- 0.2 (better)**, partidos won from a random score, paired over the pool

2,000 duplicate start pairs per opponent, seed 1, target 30, 129.7 s. ms per decision: rl-credit-half-clutch mean 0.0079, p50 0.0066, p95 0.0114; champion mean 0.0084, p50 0.0063, p95 0.0111.

| Opponent         | rl-credit-half-clutch | champion      | Difference    |
| ---------------- | --------------------- | ------------- | ------------- |
| rl-partido-nomem | 52.9% +/- 1.8         | 52.3% +/- 1.8 | +0.6% +/- 0.6 |
| pimc-cards       | 53.0% +/- 1.8         | 51.6% +/- 1.8 | +1.3% +/- 0.7 |
| rl-maniac2-mem   | 53.1% +/- 1.8         | 51.9% +/- 1.8 | +1.3% +/- 0.6 |
| odds2-pool-1     | 56.8% +/- 1.8         | 56.4% +/- 1.8 | +0.4% +/- 0.6 |
| odds-tuned-1     | 58.2% +/- 1.8         | 57.2% +/- 1.8 | +1.0% +/- 0.7 |
| calentador       | 58.4% +/- 1.8         | 56.9% +/- 1.8 | +1.4% +/- 0.7 |
| scorekeeper      | 59.3% +/- 1.8         | 57.9% +/- 1.8 | +1.4% +/- 0.7 |
| derecho          | 62.1% +/- 1.8         | 61.8% +/- 1.8 | +0.4% +/- 0.7 |
| mirror           | 63.1% +/- 1.8         | 61.3% +/- 1.8 | +1.8% +/- 0.6 |
| trampero         | 63.7% +/- 1.8         | 62.8% +/- 1.8 | +0.9% +/- 0.6 |
| sheriff          | 64.3% +/- 1.8         | 63.8% +/- 1.8 | +0.5% +/- 0.6 |
| caller           | 65.3% +/- 1.8         | 63.9% +/- 1.8 | +1.4% +/- 0.6 |
| mentiroso        | 65.6% +/- 1.7         | 63.8% +/- 1.8 | +1.8% +/- 0.7 |
| calculista       | 66.5% +/- 1.8         | 66.5% +/- 1.8 | 0.0% +/- 0.5  |
| shover           | 67.5% +/- 1.7         | 66.6% +/- 1.7 | +0.9% +/- 0.7 |
| ahorrativo       | 71.0% +/- 1.7         | 72.1% +/- 1.7 | -1.1% +/- 0.5 |
| maniac           | 72.6% +/- 1.7         | 69.6% +/- 1.7 | +3.0% +/- 0.7 |
| prolijo          | 72.7% +/- 1.7         | 73.6% +/- 1.7 | -0.9% +/- 0.5 |
| envidioso        | 72.8% +/- 1.7         | 71.6% +/- 1.7 | +1.2% +/- 0.6 |
| camaleon         | 73.2% +/- 1.6         | 71.4% +/- 1.7 | +1.8% +/- 0.6 |
| random           | 78.9% +/- 1.5         | 78.1% +/- 1.6 | +0.8% +/- 0.7 |
| cauteloso        | 92.3% +/- 1.0         | 92.0% +/- 1.0 | +0.3% +/- 0.3 |
| pool             | 65.6% +/- 1.5         | 64.7% +/- 1.5 | +0.9% +/- 0.2 |

## Verdict

Verdict: keep

Confirmed: +0.9% +/- 0.2 from random scores, +0.6% +/- 0.3 from 0-0 (note 0079). Not promoted: a hunter wins more against it than against the champion (note 0080).
