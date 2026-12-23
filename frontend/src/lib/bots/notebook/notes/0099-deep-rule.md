# 0099 deep-rule

2026-12-23

## Hypothesis

The same net and minutes as deep-cards but with the smart bot's rule choosing the card: it gains at least 1% less, so the card choice is worth training.

## Command

```
pnpm lab deep --teacher rl-improve-0097 --minutes 15 --slug deep-rule --cards 0 --hypothesis 'The same net and minutes as deep-cards but with the smart bot'\''s rule choosing the card: it gains at least 1% less, so the card choice is worth training.'
```

## Results

Started by imitating rl-improve-0097 over 40,000 partidos (cross-entropy 0.243).

Gate: champion; checks: 1,000 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 83.1%             | +1.3% +/- 0.3    |
| 5       | 68,800           | 75.7%           | 0.20    | 86.6%             | +4.8% +/- 0.5    |
| 10      | 138,800          | 77.7%           | 0.19    | 88.0%             | +6.2% +/- 0.5    |
| 15      | 207,600          | 78.1%           | 0.19    | 88.3%             | +6.6% +/- 0.5    |

## Verdict

Verdict: drop

Confirmed: +6.6% at the check against +10.5% for deep-cards, with as many partidos. Choosing the card is worth about 4% of partidos over the pool; what the rest comes from (inputs, size or trainer) this run doesn't separate.
