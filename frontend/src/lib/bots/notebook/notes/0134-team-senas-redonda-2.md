# 0134 team-senas-redonda-2

2026-12-29

## Hypothesis

Three million more partidos against stronger rivals (earlier nets, itself as it was, a bot that searches), with every move of half its decisions replayed, beat the current champion by at least 5% of partidos over the held-out teams, and head to head.

## Command

```
pnpm lab team deep --players 6 --init team-senas-redonda --share 0 --partidos 3000000 --checks 8 --replay-share 0.5 --self 0.1 --batch 200 --price-every 6 --check-units 300 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-sheriff-table@alone;local-ahorrativo-table@liar;local-ahorrativo-table@socio;local-caller-table@live;local-mentiroso-table@live;local-envidioso-table@socio;local-prolijo-table@live;local-maniac-table@live;local-faltero-table@liar;local-shover-table@socio;local-callado-table@live;local-sheriff-table@live+local-prolijo-table@live;team-senas-redonda;team-senas-redonda-m2;team-senas-redonda-m5;team-shared-redonda;team-deep-redonda;planner:samples=4,share=1;planner:samples=4,share=0' --seed 61 --state /mnt/project-files/bots-training/team-senas-redonda-2.state.json --slug team-senas-redonda-2 --hypothesis 'Three million more partidos against stronger rivals (earlier nets, itself as it was, a bot that searches), with every move of half its decisions replayed, beat the current champion by at least 5% of partidos over the held-out teams, and head to head.'
```

## Results

Gate: local-sheriff-table@live; checks: 300 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 77.7%             | +28.5% +/- 1.4   |
| 12      | 375,000          | 73.8%           | 0.26    | 82.5%             | +33.3% +/- 1.4   |
| 24      | 750,000          | 78.0%           | 0.27    | 83.4%             | +34.3% +/- 1.4   |
| 36      | 1,125,000        | 78.9%           | 0.27    | 84.2%             | +35.0% +/- 1.4   |
| 49      | 1,500,000        | 79.7%           | 0.26    | 84.0%             | +34.9% +/- 1.4   |
| 62      | 1,875,000        | 80.0%           | 0.26    | 85.3%             | +36.2% +/- 1.4   |
| 74      | 2,250,000        | 80.3%           | 0.26    | 85.3%             | +36.1% +/- 1.4   |
| 87      | 2,625,000        | 80.6%           | 0.27    | 85.2%             | +36.0% +/- 1.4   |
| 100     | 3,000,000        | 80.7%           | 0.27    | 85.5%             | +36.4% +/- 1.4   |

6119 s.

## Verdict

Verdict: keep

Against the champion on fresh deals: the next note.
