# 0070 rl-derecho-2-clutch

2026-12-21

## Hypothesis

rl-derecho-2 (note 0068) with clutch (note 0069) beats the champion over the pool by >= 1% of partidos on a fresh seed, and by >= 1% against derecho.

## Command

```
pnpm lab eval rl-derecho-2-clutch --vs champion --workers 4 --slug rl-derecho-2-clutch --hypothesis 'rl-derecho-2 (note 0068) with clutch (note 0069) beats the champion over the pool by >= 1% of partidos on a fresh seed, and by >= 1% against derecho.'
```

## Results

**rl-derecho-2-clutch vs champion: +1.4% +/- 0.2 (better)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1, target 30, 252.4 s. ms per decision: rl-derecho-2-clutch mean 0.0082, p50 0.0066, p95 0.0120; champion mean 0.0089, p50 0.0086, p95 0.0135.

| Opponent         | rl-derecho-2-clutch | champion       | Difference    |
| ---------------- | ------------------- | -------------- | ------------- |
| rl-partido-nomem | 55.1% +/- 0.9       | 52.3% +/- 0.8  | +2.8% +/- 0.9 |
| pimc-cards       | 58.8% +/- 1.3       | 55.7% +/- 1.3  | +3.0% +/- 0.9 |
| odds2-pool-1     | 66.6% +/- 1.1       | 63.4% +/- 1.1  | +3.2% +/- 0.9 |
| odds-tuned-1     | 72.0% +/- 1.1       | 69.0% +/- 1.1  | +3.0% +/- 0.8 |
| smart-tuned-1    | 73.5% +/- 1.2       | 70.3% +/- 1.2  | +3.1% +/- 0.9 |
| scorekeeper      | 77.0% +/- 1.1       | 74.5% +/- 1.1  | +2.4% +/- 0.8 |
| derecho          | 78.0% +/- 1.1       | 76.3% +/- 1.1  | +1.8% +/- 0.7 |
| trampero         | 82.0% +/- 1.1       | 80.9% +/- 1.1  | +1.1% +/- 0.7 |
| mirror           | 82.7% +/- 1.1       | 80.2% +/- 1.1  | +2.5% +/- 0.7 |
| mentiroso        | 84.4% +/- 1.0       | 83.2% +/- 1.0  | +1.2% +/- 0.7 |
| sheriff          | 86.5% +/- 1.0       | 85.9% +/- 1.0  | +0.6% +/- 0.5 |
| caller           | 87.5% +/- 1.0       | 86.9% +/- 1.0  | +0.5% +/- 0.5 |
| calculista       | 88.7% +/- 0.9       | 86.5% +/- 1.0  | +2.2% +/- 0.5 |
| shover           | 89.1% +/- 0.9       | 88.2% +/- 0.9  | +0.9% +/- 0.6 |
| maniac           | 90.2% +/- 0.9       | 90.5% +/- 0.9  | -0.4% +/- 0.7 |
| camaleon         | 91.7% +/- 0.8       | 92.3% +/- 0.8  | -0.6% +/- 0.7 |
| envidioso        | 94.5% +/- 0.7       | 94.4% +/- 0.7  | +0.1% +/- 0.3 |
| ahorrativo       | 94.8% +/- 0.7       | 94.1% +/- 0.7  | +0.6% +/- 0.4 |
| prolijo          | 95.9% +/- 0.6       | 95.3% +/- 0.6  | +0.6% +/- 0.3 |
| random           | 97.0% +/- 0.5       | 96.5% +/- 0.6  | +0.5% +/- 0.5 |
| cauteloso        | 100.0% +/- 0.0      | 100.0% +/- 0.0 | 0.0% +/- 0.0  |
| pool             | 83.1% +/- 0.4       | 81.7% +/- 0.5  | +1.4% +/- 0.2 |

## Verdict

Verdict: keep

+1.4% +/- 0.2 of partidos over the pool on a fresh seed (2,000 pairs per opponent): +2.8-3.2% against the strongest bots (rl-partido-nomem, pimc-cards, odds2-pool-1, odds-tuned-1, smart-tuned-1), +1.8% +/- 0.7 against derecho; -0.4% and -0.6% against maniac and camaleon, within noise. p95 0.012 ms. Its exploitability is next (hunter).
