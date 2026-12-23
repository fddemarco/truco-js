# 0100 deep-value

2026-12-23

## Hypothesis

The same net and minutes as deep-cards learning each move's worth and playing the best (deep Monte Carlo, as DouZero) instead of a policy: within 1% of deep-cards.

## Command

```
pnpm lab deep --teacher rl-improve-0097 --minutes 15 --slug deep-value --learn value --hypothesis 'The same net and minutes as deep-cards learning each move'\''s worth and playing the best (deep Monte Carlo, as DouZero) instead of a policy: within 1% of deep-cards.'
```

## Results

Started by imitating rl-improve-0097 over 40,000 partidos (cross-entropy 0.265).

Gate: champion; checks: 1,000 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 83.1%             | +1.3% +/- 0.3    |
| 5       | 124,000          | 67.8%           | 0.00    | 88.7%             | +7.0% +/- 0.6    |
| 10      | 274,800          | 72.2%           | 0.00    | 90.3%             | +8.5% +/- 0.6    |
| 15      | 400,400          | 73.1%           | 0.00    | 91.3%             | +9.5% +/- 0.5    |

## Verdict

Verdict: iterate

Within 1% of deep-cards, as predicted: +9.5% at the check. On fresh deals it is 1.3% behind over the pool and 5.5% ahead on the bots held out of training, the best there (note 0105). One run each.
