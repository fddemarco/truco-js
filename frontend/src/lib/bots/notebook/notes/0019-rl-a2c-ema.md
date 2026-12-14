# 0019 rl-a2c-ema

2026-12-14

## Hypothesis

Playing the moving average of the weights (ema 0.98) instead of the last update cuts the swings between gated evals (about 3-4% in notes 0015 and 0018) and, from note 0018's best, passes odds2-pool-1 (paired diff > 0).

## Command

```
pnpm lab rl --iterations 20 --updates 50 --batch 4000 --lr 0.001 --ema 0.98 --init /tmp/scratch/rl-ft-best.json --seed 5 --workers 2 --slug rl-a2c-ema --hypothesis 'Playing the moving average of the weights (ema 0.98) instead of the last update cuts the swings between gated evals (about 3-4% in notes 0015 and 0018) and, from note 0018'\''s best, passes odds2-pool-1 (paired diff > 0).'
```

## Results

Gate: odds2-pool-1; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, caller, sheriff, mentiroso, envidioso, prolijo.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 1         | 200,000       | 0.161       | 0.21    | 76.0%             | -3.2% +/- 0.7    | yes (league 1) |
| 2         | 400,000       | 0.089       | 0.20    | 76.0%             | -3.2% +/- 0.8    | no             |
| 3         | 600,000       | 0.091       | 0.20    | 76.2%             | -3.0% +/- 0.8    | yes (league 2) |
| 4         | 800,000       | 0.088       | 0.21    | 76.0%             | -3.3% +/- 0.8    | no             |
| 5         | 1,000,000     | 0.089       | 0.21    | 75.2%             | -4.0% +/- 0.8    | no             |
| 6         | 1,200,000     | 0.087       | 0.21    | 75.4%             | -3.8% +/- 0.8    | no             |
| 7         | 1,400,000     | 0.088       | 0.20    | 75.8%             | -3.5% +/- 0.8    | no             |
| 8         | 1,600,000     | 0.088       | 0.20    | 75.5%             | -3.8% +/- 0.8    | no             |
| 9         | 1,800,000     | 0.089       | 0.20    | 76.0%             | -3.2% +/- 0.8    | no             |
| 10        | 2,000,000     | 0.090       | 0.20    | 75.6%             | -3.6% +/- 0.8    | no             |
| 11        | 2,200,000     | 0.093       | 0.18    | 76.1%             | -3.1% +/- 0.8    | no             |
| 12        | 2,400,000     | 0.094       | 0.18    | 77.9%             | -1.3% +/- 0.7    | yes (league 3) |
| 13        | 2,600,000     | 0.095       | 0.18    | 77.9%             | -1.3% +/- 0.7    | yes (league 4) |
| 14        | 2,800,000     | 0.091       | 0.18    | 76.3%             | -2.9% +/- 0.8    | no             |
| 15        | 3,000,000     | 0.091       | 0.19    | 76.7%             | -2.5% +/- 0.7    | no             |
| 16        | 3,200,000     | 0.097       | 0.19    | 74.7%             | -4.5% +/- 0.8    | no             |
| 17        | 3,400,000     | 0.090       | 0.19    | 74.7%             | -4.5% +/- 0.8    | no             |
| 18        | 3,600,000     | 0.090       | 0.19    | 75.3%             | -3.9% +/- 0.7    | no             |
| 19        | 3,800,000     | 0.093       | 0.19    | 76.6%             | -2.6% +/- 0.7    | no             |
| 20        | 4,000,000     | 0.092       | 0.19    | 76.0%             | -3.2% +/- 0.7    | no             |

## Verdict

Verdict: drop

Refuted: the averaged weights swing less (-2.5% to -4.5% at the gate, against 3-4% swings before) but never pass odds2-pool-1; the best was -2.5%, no better than note 0018. Averaging is a cheap stabilizer worth keeping on, not a gain by itself.
