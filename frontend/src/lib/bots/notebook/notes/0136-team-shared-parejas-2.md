# 0136 team-shared-parejas-2

2026-12-29

## Hypothesis

Three million more partidos against stronger rivals (earlier nets, itself as it was, a bot that searches), with every move of half its decisions replayed, beat the current champion by at least 5% of partidos over the held-out teams, and head to head.

## Command

```
pnpm lab team deep --players 4 --init team-shared-parejas --share 1 --partidos 3000000 --checks 8 --replay-share 0.5 --self 0.1 --batch 200 --price-every 6 --check-units 300 --pool 'local-sheriff-table@oracle;local-ahorrativo-table@oracle;local-caller-table@oracle;local-mentiroso-table@oracle;local-envidioso-table@oracle;local-prolijo-table@oracle;local-maniac-table@oracle;local-faltero-table@oracle;local-shover-table@oracle;local-callado-table@oracle;local-sheriff-table@live;local-mentiroso-table@live;local-shover-table@socio;team-shared-parejas;team-shared-parejas-m2;team-shared-parejas-m5;team-senas-parejas;team-deep-parejas;planner:samples=4,share=1;planner:samples=4,share=0' --seed 61 --state /mnt/project-files/bots-training/team-shared-parejas-2.state.json --slug team-shared-parejas-2 --hypothesis 'Three million more partidos against stronger rivals (earlier nets, itself as it was, a bot that searches), with every move of half its decisions replayed, beat the current champion by at least 5% of partidos over the held-out teams, and head to head.'
```

## Results

Gate: local-sheriff-table@oracle; checks: 300 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 80.3%             | +28.6% +/- 1.5   |
| 10      | 375,000          | 75.6%           | 0.17    | 82.6%             | +31.0% +/- 1.6   |
| 19      | 750,000          | 78.3%           | 0.15    | 83.4%             | +31.8% +/- 1.6   |
| 28      | 1,125,000        | 79.7%           | 0.14    | 84.9%             | +33.3% +/- 1.6   |
| 37      | 1,500,000        | 80.5%           | 0.14    | 85.3%             | +33.6% +/- 1.5   |
| 47      | 1,875,000        | 80.8%           | 0.15    | 85.6%             | +33.9% +/- 1.5   |
| 56      | 2,250,000        | 81.3%           | 0.15    | 85.2%             | +33.6% +/- 1.6   |
| 65      | 2,625,000        | 81.3%           | 0.16    | 85.4%             | +33.8% +/- 1.6   |
| 74      | 3,000,000        | 81.6%           | 0.16    | 85.6%             | +34.0% +/- 1.6   |

4508 s.

## Verdict

Verdict: keep

Against the champion on fresh deals: the next note.
