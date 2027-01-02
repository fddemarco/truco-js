# 0107 deep-32-search-40

2026-12-23

## Hypothesis

Trusting the search more (eta 40 instead of 10) gains more than eta 10 did in note 0106.

## Command

```
pnpm lab eval deep-32-search-40 --vs deep-32 --pool fox,odds2-pool-1,comeback,maniac,rl-straight-2-clutch,sheriff,hunter-falta-lover-clutch-1,hunter-improve-2,threshold-tuned-1,champion --ladder 300 --seed 77 --slug deep-32-search-40 --hypothesis 'Trusting the search more (eta 40 instead of 10) gains more than eta 10 did in note 0106.'
```

## Results

**deep-32-search-40 vs deep-32: +0.1% +/- 0.8 (inconclusive)**, matches won, paired over the pool

300 duplicate match pairs per opponent, seed 77, target 30, 148.6 s. ms per decision: deep-32-search-40 mean 1.6335, p50 1.2882, p95 3.9306; deep-32 mean 0.0055, p50 0.0050, p95 0.0079.

| Opponent                    | deep-32-search-40 | deep-32       | Difference    |
| --------------------------- | ----------------- | ------------- | ------------- |
| hunter-improve-2            | 71.5% +/- 3.3     | 69.2% +/- 3.3 | +2.3% +/- 3.7 |
| hunter-falta-lover-clutch-1 | 72.3% +/- 3.3     | 68.3% +/- 3.2 | +4.0% +/- 3.4 |
| threshold-tuned-1           | 81.5% +/- 2.8     | 82.0% +/- 2.7 | -0.5% +/- 2.6 |
| odds2-pool-1                | 84.2% +/- 2.7     | 83.0% +/- 2.7 | +1.2% +/- 2.4 |
| fox                         | 87.8% +/- 2.5     | 91.2% +/- 2.2 | -3.3% +/- 2.2 |
| comeback                    | 88.3% +/- 2.4     | 89.7% +/- 2.3 | -1.3% +/- 2.0 |
| champion                    | 89.0% +/- 2.4     | 87.3% +/- 2.5 | +1.7% +/- 2.1 |
| sheriff                     | 90.2% +/- 2.3     | 92.3% +/- 2.0 | -2.2% +/- 1.8 |
| maniac                      | 90.7% +/- 2.3     | 90.7% +/- 2.2 | 0.0% +/- 2.2  |
| rl-straight-2-clutch        | 90.7% +/- 2.2     | 91.0% +/- 2.2 | -0.3% +/- 1.7 |
| pool                        | 84.6% +/- 1.3     | 84.5% +/- 1.2 | +0.1% +/- 0.8 |

## Verdict

Verdict: drop

Refuted: +0.1% +/- 0.8.
