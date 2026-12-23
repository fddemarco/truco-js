# 0101 deep-set

2026-12-23

## Hypothesis

The net of deep-cards plus a context learned from every earlier mano, averaged (a set): at least 1% better than deep-cards with the same minutes, from reading the rival's style.

## Command

```
pnpm lab deep --teacher rl-improve-0097 --minutes 15 --slug deep-set --history set --hypothesis 'The net of deep-cards plus a context learned from every earlier mano, averaged (a set): at least 1% better than deep-cards with the same minutes, from reading the rival'\''s style.'
```

## Results

Started by imitating rl-improve-0097 over 40,000 partidos (cross-entropy 0.267).

Gate: champion; checks: 1,000 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 83.2%             | +1.4% +/- 0.3    |
| 5       | 54,400           | 77.2%           | 0.26    | 90.4%             | +8.6% +/- 0.5    |
| 10      | 110,800          | 81.1%           | 0.25    | 92.0%             | +10.2% +/- 0.5   |
| 15      | 166,000          | 82.5%           | 0.25    | 92.5%             | +10.7% +/- 0.5   |

## Verdict

Verdict: drop

Refuted: +10.7% against +10.5% for deep-cards at the check, within the error, with 14% fewer partidos in the same minutes.
