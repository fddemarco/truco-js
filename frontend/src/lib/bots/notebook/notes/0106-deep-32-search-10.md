# 0106 deep-32-search-10

2026-12-23

## Hypothesis

Searching with the net in both seats (32 deals of the hidden cards, one mirror-descent step from its policy, eta 10) beats deep-32 by at least 1% over ten rivals.

## Command

```
pnpm lab eval deep-32-search-10 --vs deep-32 --pool fox,odds2-pool-1,comeback,maniac,rl-straight-2-clutch,sheriff,hunter-falta-lover-clutch-1,hunter-improve-2,threshold-tuned-1,champion --ladder 300 --seed 77 --slug deep-32-search-10 --hypothesis 'Searching with the net in both seats (32 deals of the hidden cards, one mirror-descent step from its policy, eta 10) beats deep-32 by at least 1% over ten rivals.'
```

## Results

**deep-32-search-10 vs deep-32: +0.4% +/- 0.5 (inconclusive)**, matches won, paired over the pool

300 duplicate match pairs per opponent, seed 77, target 30, 138.3 s. ms per decision: deep-32-search-10 mean 1.5313, p50 1.2461, p95 3.6574; deep-32 mean 0.0054, p50 0.0050, p95 0.0059.

| Opponent                    | deep-32-search-10 | deep-32       | Difference    |
| --------------------------- | ----------------- | ------------- | ------------- |
| hunter-falta-lover-clutch-1 | 70.3% +/- 3.1     | 68.3% +/- 3.2 | +2.0% +/- 2.3 |
| hunter-improve-2            | 72.3% +/- 3.3     | 69.2% +/- 3.3 | +3.2% +/- 2.6 |
| odds2-pool-1                | 82.7% +/- 2.7     | 83.0% +/- 2.7 | -0.3% +/- 1.8 |
| threshold-tuned-1           | 82.7% +/- 2.7     | 82.0% +/- 2.7 | +0.7% +/- 1.8 |
| champion                    | 87.3% +/- 2.5     | 87.3% +/- 2.5 | 0.0% +/- 1.7  |
| comeback                    | 89.3% +/- 2.3     | 89.7% +/- 2.3 | -0.3% +/- 1.5 |
| fox                         | 89.8% +/- 2.3     | 91.2% +/- 2.2 | -1.3% +/- 1.5 |
| rl-straight-2-clutch        | 91.0% +/- 2.2     | 91.0% +/- 2.2 | 0.0% +/- 1.3  |
| maniac                      | 91.5% +/- 2.1     | 90.7% +/- 2.2 | +0.8% +/- 1.7 |
| sheriff                     | 91.5% +/- 2.1     | 92.3% +/- 2.0 | -0.8% +/- 1.3 |
| pool                        | 84.9% +/- 1.2     | 84.5% +/- 1.2 | +0.4% +/- 0.5 |

## Verdict

Verdict: drop

Not shown: +0.4% +/- 0.5 for about 280 times the time per decision.
