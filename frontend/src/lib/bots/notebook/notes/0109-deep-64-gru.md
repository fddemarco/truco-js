# 0109 deep-64-gru

2026-12-23

## Hypothesis

With 55 minutes instead of 15, a net twice as wide with a learned memory of the rival (64 units, GRU) passes deep-32-long, which had the same minutes in total.

## Command

```
pnpm lab deep --teacher rl-improve-0097 --hidden 64 --history gru --minutes 55 --checks 4 --seed 22 --slug deep-64-gru --hypothesis 'With 55 minutes instead of 15, a net twice as wide with a learned memory of the rival (64 units, GRU) passes deep-32-long, which had the same minutes in total.'
```

## Results

Started by imitating rl-improve-0097 over 40,000 partidos (cross-entropy 0.290).

Gate: champion; checks: 1,000 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 82.8%             | +1.0% +/- 0.4    |
| 14      | 259,200          | 80.8%           | 0.27    | 93.1%             | +11.3% +/- 0.5   |
| 28      | 538,800          | 85.8%           | 0.22    | 95.6%             | +13.8% +/- 0.5   |
| 41      | 863,600          | 87.2%           | 0.21    | 96.2%             | +14.4% +/- 0.6   |
| 55      | 1,106,400        | 87.8%           | 0.21    | 96.4%             | +14.7% +/- 0.6   |

## Verdict

Verdict: iterate

Confirmed over the pool, +14.5% against +13.0% (note 0110), but not elsewhere: 2.7% behind deep-32-long on the held-out bots, 48.1% +/- 1.2 head to head, and 9.8% +/- 4.5 behind against pimc-cards. It changed the width, the memory and the start at once, so this run doesn't say which of them ties it to the rivals it trained on. Not promoted: people aren't in the pool.
