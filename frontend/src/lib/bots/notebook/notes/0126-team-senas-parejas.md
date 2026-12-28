# 0126 team-senas-parejas

2026-12-28

## Hypothesis

Trained from nothing against rivals that count their card on the table, a net that uses señas beats the current champion by at least 5% of partidos over the held-out teams, and sings fewer than 1 truco already lost per 100 manos.

## Command

```
pnpm lab team deep --players 4 --share 0 --minutes 20 --checks 4 --seed 41 --keep 0,0.5,1,2,3,5,8,12,16 --slug team-senas-parejas --hypothesis 'Trained from nothing against rivals that count their card on the table, a net that uses señas beats the current champion by at least 5% of partidos over the held-out teams, and sings fewer than 1 truco already lost per 100 manos.'
```

## Results

Started by imitating local-sheriff-table@live over 16,000 partidos (cross-entropy 0.042).

Gate: local-sheriff-table@live; checks: 400 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 57.6%             | -2.0% +/- 0.6    |
| 5       | 268,160          | 74.3%           | 0.21    | 84.1%             | +24.5% +/- 1.4   |
| 10      | 563,040          | 79.5%           | 0.19    | 86.0%             | +26.3% +/- 1.3   |
| 15      | 863,040          | 81.1%           | 0.19    | 86.2%             | +26.6% +/- 1.3   |
| 20      | 1,163,360        | 82.2%           | 0.19    | 87.0%             | +27.4% +/- 1.3   |

1258 s.

## Verdict

Verdict: keep

Sings 0.1 trucos already lost per 100 manos against local-tuned-table@live (the old champion: 2.9), so that half held. Against the champion on fresh deals: note 0130.
