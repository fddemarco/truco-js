# 0127 team-shared-parejas

2026-12-28

## Hypothesis

A net that sees its whole team's cards, trained mostly against teams that see theirs, beats the current champion by at least 10% of partidos over the held-out teams, and sings fewer than 1 truco already lost per 100 manos.

## Command

```
pnpm lab team deep --players 4 --share 1 --minutes 20 --checks 4 --seed 41 --keep 0,0.5,1,2,3,5,8,12,16 --slug team-shared-parejas --hypothesis 'A net that sees its whole team'\''s cards, trained mostly against teams that see theirs, beats the current champion by at least 10% of partidos over the held-out teams, and sings fewer than 1 truco already lost per 100 manos.'
```

## Results

Started by imitating local-sheriff-table@oracle over 16,000 partidos (cross-entropy 0.043).

Gate: local-sheriff-table@oracle; checks: 400 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 61.6%             | -0.8% +/- 0.4    |
| 5       | 256,960          | 74.8%           | 0.17    | 82.9%             | +20.6% +/- 1.3   |
| 10      | 506,880          | 80.4%           | 0.17    | 84.6%             | +22.2% +/- 1.3   |
| 15      | 738,560          | 81.7%           | 0.19    | 85.3%             | +22.9% +/- 1.3   |
| 20      | 973,120          | 82.6%           | 0.20    | 86.3%             | +24.0% +/- 1.3   |

1251 s.

## Verdict

Verdict: keep

Sings 0.5 trucos already lost per 100 manos against local-tuned-table@oracle, so that half held. Against the champion on fresh deals: note 0131.
