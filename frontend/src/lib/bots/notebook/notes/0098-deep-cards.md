# 0098 deep-cards

2026-12-23

## Hypothesis

Two layers of 128 that see the cards and pick which one to play, trained for 15 minutes from an imitation of rl-improve-0097, beat the champion by at least 3% of partidos over the pool.

## Command

```
pnpm lab deep --teacher rl-improve-0097 --minutes 15 --slug deep-cards --hypothesis 'Two layers of 128 that see the cards and pick which one to play, trained for 15 minutes from an imitation of rl-improve-0097, beat the champion by at least 3% of partidos over the pool.'
```

## Results

Started by imitating rl-improve-0097 over 40,000 partidos (cross-entropy 0.265).

Gate: champion; checks: 1,000 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 83.1%             | +1.3% +/- 0.3    |
| 5       | 64,000           | 76.6%           | 0.27    | 89.7%             | +7.9% +/- 0.5    |
| 10      | 133,200          | 81.3%           | 0.26    | 91.9%             | +10.2% +/- 0.5   |
| 15      | 194,000          | 82.3%           | 0.25    | 92.3%             | +10.5% +/- 0.5   |

## Verdict

Verdict: keep

Confirmed: +10.5% +/- 0.5 at the check, +9.7% +/- 0.7 on fresh deals (note 0105) and +24.3% +/- 1.1 on bots held out of training. One run.
