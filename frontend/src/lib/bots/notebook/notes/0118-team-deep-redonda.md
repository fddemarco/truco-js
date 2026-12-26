# 0118 team-deep-redonda

2026-12-26

## Hypothesis

The 1 v 1 champion's net and training, on what a team seat sees, beat the best team bot at the table (local-sheriff@liar) by at least 15% of partidos over the pool.

## Command

```
pnpm lab team deep --players 6 --minutes 20 --checks 4 --seed 31 --slug team-deep-redonda --hypothesis 'The 1 v 1 champion'\''s net and training, on what a team seat sees, beat the best team bot at the table (local-sheriff@liar) by at least 15% of partidos over the pool.'
```

## Results

Started by imitating local-sheriff@live over 16,000 partidos (cross-entropy 0.044).

Gate: local-sheriff@liar; checks: 400 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 58.0%             | -4.2% +/- 0.9    |
| 5       | 250,720          | 81.4%           | 0.19    | 91.7%             | +29.5% +/- 1.1   |
| 10      | 487,840          | 86.8%           | 0.21    | 93.2%             | +31.0% +/- 1.1   |
| 15      | 726,240          | 88.6%           | 0.24    | 93.8%             | +31.6% +/- 1.1   |
| 20      | 971,680          | 89.2%           | 0.25    | 94.1%             | +31.9% +/- 1.0   |

1256 s.

## Verdict

Verdict: keep

Confirmed: +31.9% +/- 1.0 at the last check; the last five minutes added 0.3%. Held-out teams in note 0120. Not offered at the table yet.
