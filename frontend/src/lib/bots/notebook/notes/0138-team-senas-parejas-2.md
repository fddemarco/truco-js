# 0138 team-senas-parejas-2

2026-12-29

## Hypothesis

Three million more partidos against stronger rivals (earlier nets, itself as it was, a bot that searches), with every move of half its decisions replayed, beat the current champion by at least 5% of partidos over the held-out teams, and head to head.

## Command

```
pnpm lab team deep --players 4 --init team-senas-parejas --share 0 --partidos 3000000 --checks 8 --replay-share 0.5 --self 0.1 --batch 200 --price-every 6 --check-units 300 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-sheriff-table@alone;local-ahorrativo-table@liar;local-ahorrativo-table@socio;local-caller-table@live;local-mentiroso-table@live;local-envidioso-table@socio;local-prolijo-table@live;local-maniac-table@live;local-faltero-table@liar;local-shover-table@socio;local-callado-table@live;local-sheriff-table@live+local-prolijo-table@live;team-senas-parejas;team-senas-parejas-m2;team-senas-parejas-m5;team-shared-parejas;team-deep-parejas;planner:samples=4,share=1;planner:samples=4,share=0' --seed 61 --state /mnt/project-files/bots-training/team-senas-parejas-2.state.json --slug team-senas-parejas-2 --hypothesis 'Three million more partidos against stronger rivals (earlier nets, itself as it was, a bot that searches), with every move of half its decisions replayed, beat the current champion by at least 5% of partidos over the held-out teams, and head to head.'
```

## Results

Gate: local-sheriff-table@live; checks: 300 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 78.8%             | +29.3% +/- 1.5   |
| 8       | 375,000          | 73.4%           | 0.19    | 81.7%             | +32.2% +/- 1.5   |
| 15      | 750,000          | 76.1%           | 0.18    | 82.9%             | +33.4% +/- 1.5   |
| 22      | 1,125,000        | 77.4%           | 0.18    | 83.9%             | +34.4% +/- 1.4   |
| 30      | 1,500,000        | 78.6%           | 0.18    | 84.5%             | +35.0% +/- 1.4   |
| 37      | 1,875,000        | 78.9%           | 0.18    | 84.8%             | +35.3% +/- 1.4   |
| 44      | 2,250,000        | 79.4%           | 0.19    | 84.4%             | +34.8% +/- 1.5   |
| 52      | 2,625,000        | 80.1%           | 0.19    | 85.7%             | +36.2% +/- 1.4   |
| 60      | 3,000,000        | 80.8%           | 0.20    | 85.7%             | +36.2% +/- 1.4   |

3668 s.

## Verdict

Verdict: keep

Against the champion on fresh deals: the next note.
