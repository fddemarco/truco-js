# 0117 team-deep-parejas

2026-12-26

## Hypothesis

The 1 v 1 champion's net and training, on what a team seat sees, beat the best team bot at the table (local-sheriff@liar) by at least 15% of partidos over the pool.

## Command

```
pnpm lab team deep --players 4 --minutes 20 --checks 4 --seed 31 --slug team-deep-parejas --hypothesis 'The 1 v 1 champion'\''s net and training, on what a team seat sees, beat the best team bot at the table (local-sheriff@liar) by at least 15% of partidos over the pool.'
```

## Results

Started by imitating local-sheriff@live over 16,000 partidos (cross-entropy 0.051).

Gate: local-sheriff@liar; checks: 400 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 58.0%             | -4.2% +/- 0.8    |
| 5       | 416,640          | 84.5%           | 0.20    | 92.5%             | +30.4% +/- 1.1   |
| 10      | 782,400          | 89.7%           | 0.20    | 94.3%             | +32.2% +/- 1.0   |
| 15      | 1,164,960        | 90.8%           | 0.20    | 94.8%             | +32.6% +/- 1.0   |
| 20      | 1,533,760        | 91.5%           | 0.21    | 94.9%             | +32.7% +/- 1.0   |

1242 s.

## Verdict

Verdict: keep

Confirmed: +32.7% +/- 1.0 at the last check; the last five minutes added 0.1%. Held-out teams in note 0119. Not offered at the table yet.
