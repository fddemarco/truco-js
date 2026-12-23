# 0108 deep-32-long

2026-12-23

## Hypothesis

Forty more minutes from deep-32 beat it over the pool on fresh deals by at least 0.5%, without losing on the bots held out of training.

## Command

```
pnpm lab deep --init deep-32 --minutes 40 --checks 4 --seed 21 --slug deep-32-long --hypothesis 'Forty more minutes from deep-32 beat it over the pool on fresh deals by at least 0.5%, without losing on the bots held out of training.'
```

## Results

Gate: champion; checks: 1,000 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 10      | 683,600          | 84.7%           | 0.17    | 93.8%             | +12.0% +/- 0.5   |
| 20      | 1,414,800        | 85.8%           | 0.17    | 94.6%             | +12.8% +/- 0.6   |
| 30      | 1,976,000        | 86.3%           | 0.18    | 94.4%             | +12.7% +/- 0.6   |
| 40      | 2,485,200        | 86.6%           | 0.18    | 94.5%             | +12.7% +/- 0.6   |

## Verdict

Verdict: keep

Confirmed: +13.0% +/- 0.6 over the champion on fresh deals, +1.7% more than deep-32, and 89.1% on the held-out bots against 84.7% (note 0110). The checks stopped rising after minute 20. Promoted.
