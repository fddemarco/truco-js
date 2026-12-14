# 0017 rl-partido

2026-12-14

## Hypothesis

Training on the change in the chance of winning the partido (a DP table over the scores, from odds2-pool-1's per-mano points) instead of the mano's points closes the gap to odds2-pool-1, warm-started from note 0015's best: paired diff above 0015's best (-8.7%) within 5M more manos.

## Command

```
pnpm lab rl --iterations 25 --updates 50 --batch 4000 --reward partido --init /tmp/scratch/rl-a2c-init.json --seed 3 --workers 2 --slug rl-partido --hypothesis 'Training on the change in the chance of winning the partido (a DP table over the scores, from odds2-pool-1'\''s per-mano points) instead of the mano'\''s points closes the gap to odds2-pool-1, warm-started from note 0015'\''s best: paired diff above 0015'\''s best (-8.7%) within 5M more manos.'
```

## Results

Gate: odds2-pool-1; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, caller, sheriff, mentiroso, envidioso, prolijo.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 1         | 200,000       | 0.052       | 0.22    | 70.3%             | -9.0% +/- 0.8    | yes (league 1) |
| 2         | 400,000       | 0.029       | 0.21    | 69.8%             | -9.4% +/- 0.8    | no             |
| 3         | 600,000       | 0.034       | 0.22    | 70.8%             | -8.5% +/- 0.7    | yes (league 2) |
| 4         | 800,000       | 0.032       | 0.23    | 68.1%             | -11.1% +/- 0.8   | no             |
| 5         | 1,000,000     | 0.037       | 0.25    | 69.0%             | -10.2% +/- 0.8   | no             |
| 6         | 1,200,000     | 0.041       | 0.26    | 71.4%             | -7.8% +/- 0.8    | yes (league 3) |
| 7         | 1,400,000     | 0.040       | 0.24    | 72.0%             | -7.2% +/- 0.8    | yes (league 4) |
| 8         | 1,600,000     | 0.042       | 0.25    | 78.4%             | -0.8% +/- 0.7    | yes (league 5) |
| 9         | 1,800,000     | 0.040       | 0.24    | 73.4%             | -5.8% +/- 0.7    | no             |
| 10        | 2,000,000     | 0.043       | 0.23    | 70.3%             | -8.9% +/- 0.8    | no             |
| 11        | 2,200,000     | 0.042       | 0.23    | 75.8%             | -3.5% +/- 0.7    | no             |
| 12        | 2,400,000     | 0.043       | 0.23    | 72.9%             | -6.4% +/- 0.7    | no             |
| 13        | 2,600,000     | 0.042       | 0.22    | 74.8%             | -4.5% +/- 0.7    | no             |
| 14        | 2,800,000     | 0.043       | 0.22    | 72.8%             | -6.4% +/- 0.8    | no             |
| 15        | 3,000,000     | 0.043       | 0.22    | 69.4%             | -9.9% +/- 0.8    | no             |
| 16        | 3,200,000     | 0.043       | 0.22    | 74.8%             | -4.4% +/- 0.7    | no             |
| 17        | 3,400,000     | 0.045       | 0.22    | 72.7%             | -6.5% +/- 0.7    | no             |
| 18        | 3,600,000     | 0.044       | 0.21    | 76.4%             | -2.8% +/- 0.7    | no             |
| 19        | 3,800,000     | 0.046       | 0.22    | 72.1%             | -7.1% +/- 0.8    | no             |
| 20        | 4,000,000     | 0.046       | 0.21    | 70.1%             | -9.1% +/- 0.7    | no             |
| 21        | 4,200,000     | 0.044       | 0.21    | 66.3%             | -12.9% +/- 0.8   | no             |
| 22        | 4,400,000     | 0.047       | 0.20    | 68.3%             | -10.9% +/- 0.7   | no             |
| 23        | 4,600,000     | 0.045       | 0.20    | 71.7%             | -7.5% +/- 0.7    | no             |
| 24        | 4,800,000     | 0.044       | 0.22    | 73.5%             | -5.8% +/- 0.7    | no             |
| 25        | 5,000,000     | 0.047       | 0.21    | 72.8%             | -6.4% +/- 0.7    | no             |

## Verdict

Verdict: iterate

Inconclusive, not kept: rewarding the change in the chance of winning the partido reached the best gate result so far, -0.8% +/- 0.7 at iteration 8 (1.6M manos, from note 0015's best at the time, about -8.7%), then drifted back to -6% to -9%: the gain came within one swing of the policy, and the gated evals swing 3-4%. The fresh-seed check of the saved best (rl-partido) is in note 0018's results. The DP table ignores how the score changes a mano's points (falta envido), and points are already capped at what the partido can use, so the two rewards mostly agree.
