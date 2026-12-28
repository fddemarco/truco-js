# 0124 team-senas-redonda

2026-12-28

## Hypothesis

Trained from nothing against rivals that count their card on the table, a net that uses señas beats the current champion by at least 5% of partidos over the held-out teams, and sings fewer than 1 truco already lost per 100 manos.

## Command

```
pnpm lab team deep --players 6 --share 0 --minutes 20 --checks 4 --seed 41 --keep 0,0.5,1,2,3,5,8,12,16 --slug team-senas-redonda --hypothesis 'Trained from nothing against rivals that count their card on the table, a net that uses señas beats the current champion by at least 5% of partidos over the held-out teams, and sings fewer than 1 truco already lost per 100 manos.'
```

## Results

Started by imitating local-sheriff-table@live over 16,000 partidos (cross-entropy 0.047).

Gate: local-sheriff-table@live; checks: 400 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 57.2%             | -2.6% +/- 0.6    |
| 5       | 156,480          | 70.1%           | 0.18    | 81.4%             | +21.7% +/- 1.3   |
| 10      | 332,160          | 75.8%           | 0.21    | 84.2%             | +24.4% +/- 1.3   |
| 15      | 500,320          | 77.8%           | 0.22    | 85.9%             | +26.1% +/- 1.3   |
| 20      | 639,040          | 78.9%           | 0.24    | 86.2%             | +26.5% +/- 1.3   |

1287 s.

## Verdict

Verdict: keep

Sings 0.1 to 0.2 trucos already lost per 100 manos, so that half held. Against the champion on fresh deals: note 0128.
