# 0110 deep-final

2026-12-23

## Hypothesis

On deals none of them has seen, deep-64-gru is ahead of deep-32-long over the pool and on the bots held out of training, and both are ahead of deep-32.

## Command

```
pnpm lab compare deep-64-gru,deep-32-long,deep-32 --units 1000 --seed 6000 --slug deep-final --hypothesis 'On deals none of them has seen, deep-64-gru is ahead of deep-32-long over the pool and on the bots held out of training, and both are ahead of deep-32.'
```

## Results

1,000 duplicate match pairs per opponent, seed 6000. Pool: 24 bots; held out: hunter-falta-lover-clutch-1, hunter-falta-lover-clutch-2, hunter-improve-1, hunter-improve-2, hunter-versus, hunter-straight, threshold-tuned-1, smart-tuned-1, trap-champ, rl-a2c-ft, rl-pfsp, es-pfsp, rl-versus-10-clutch, rl-league.

| Bot          | Pool  | vs champion    | Held out | vs champion    | Worst held out                    | Against champion | p95 ms |
| ------------ | ----- | -------------- | -------- | -------------- | --------------------------------- | ---------------- | ------ |
| deep-64-gru  | 96.2% | +14.5% +/- 0.6 | 86.3%    | +29.6% +/- 0.7 | hunter-versus 63.1%               | 92.3%            | 0.040  |
| deep-32-long | 94.7% | +13.0% +/- 0.6 | 89.1%    | +32.3% +/- 0.7 | threshold-tuned-1 74.3%           | 90.8%            | 0.009  |
| deep-32      | 93.0% | +11.3% +/- 0.5 | 84.7%    | +28.0% +/- 0.8 | hunter-falta-lover-clutch-1 69.0% | 85.9%            | 0.008  |

## Verdict

Verdict: keep

Half refuted: deep-64-gru leads over the pool (+1.5%) and trails deep-32-long on the held-out bots (-2.7%). Both are ahead of deep-32.
