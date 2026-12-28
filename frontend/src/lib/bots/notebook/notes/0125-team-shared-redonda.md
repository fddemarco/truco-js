# 0125 team-shared-redonda

2026-12-28

## Hypothesis

A net that sees its whole team's cards, trained mostly against teams that see theirs, beats the current champion by at least 10% of partidos over the held-out teams, and sings fewer than 1 truco already lost per 100 manos.

## Command

```
pnpm lab team deep --players 6 --share 1 --minutes 20 --checks 4 --seed 41 --keep 0,0.5,1,2,3,5,8,12,16 --slug team-shared-redonda --hypothesis 'A net that sees its whole team'\''s cards, trained mostly against teams that see theirs, beats the current champion by at least 10% of partidos over the held-out teams, and sings fewer than 1 truco already lost per 100 manos.'
```

## Results

Started by imitating local-sheriff-table@oracle over 16,000 partidos (cross-entropy 0.045).

Gate: local-sheriff-table@oracle; checks: 400 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 64.6%             | -0.8% +/- 0.4    |
| 5       | 130,880          | 76.1%           | 0.15    | 84.6%             | +19.2% +/- 1.2   |
| 10      | 280,960          | 82.8%           | 0.19    | 87.8%             | +22.3% +/- 1.2   |
| 15      | 439,360          | 84.2%           | 0.21    | 88.5%             | +23.1% +/- 1.2   |
| 20      | 604,480          | 85.3%           | 0.23    | 89.2%             | +23.8% +/- 1.2   |

1276 s.

## Verdict

Verdict: keep

Sings 0.1 to 0.2 trucos already lost per 100 manos, so that half held. Against the champion on fresh deals: note 0129.
