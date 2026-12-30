# 0218 team-senas-redonda-13

2026-12-30

## Hypothesis

A second cycle: with the fresh exploiter of team-senas-redonda-12 (br-12, 64.9% against it) among its rivals too, a new one trained by the same recipe wins less than 61% against it, and it loses no more than 0.5% over the held-out teams on team-senas-redonda-9.

## Command

```
pnpm lab team deep --players 6 --init team-senas-redonda-12 --partidos 600000 --checks 4 --check-units 60 --price-every 15 --falta-gap 0.1 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-ahorrativo-table@socio;local-caller-table@live;local-mentiroso-table@live;local-envidioso-table@socio;local-prolijo-table@live;local-maniac-table@live;local-faltero-table@liar;local-shover-table@socio;local-callado-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-ahorrativo-table@socio;reads-falta/90/local-caller-table@live;reads-falta/90/local-mentiroso-table@live;reads-falta/90/local-envidioso-table@socio;reads-falta/90/local-prolijo-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-faltero-table@liar;reads-falta/90/local-shover-table@socio;reads-falta/90/local-callado-table@live;team-senas-redonda-6;team-senas-redonda-8;team-senas-redonda-9;planner:samples=4,share=0;planner:samples=6,share=0;br-greedy;br-greedy;br-12;br-12;br-12;team-senas-redonda-10;team-senas-redonda-12' --seed 191 --state /mnt/project-files/bots-training/plan/team-senas-redonda-13.state.json --slug team-senas-redonda-13 --hypothesis 'A second cycle: with the fresh exploiter of team-senas-redonda-12 (br-12, 64.9% against it) among its rivals too, a new one trained by the same recipe wins less than 61% against it, and it loses no more than 0.5% over the held-out teams on team-senas-redonda-9.'
```

## Results

Gate: local-sheriff-table@live; checks: 60 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 78.9%             | +27.4% +/- 2.8   |
| 8       | 150,000          | 78.7%           | 0.27    | 80.0%             | +28.4% +/- 2.8   |
| 17      | 300,000          | 79.1%           | 0.27    | 78.9%             | +27.3% +/- 2.9   |
| 28      | 450,000          | 79.6%           | 0.28    | 80.4%             | +28.8% +/- 2.9   |
| 38      | 600,000          | 79.8%           | 0.28    | 81.6%             | +30.1% +/- 2.8   |

2367 s.

## Verdict

Verdict: iterate

Harder to exploit, 60.3% (note 0240), and 57.4% +/- 1.2 against br-12, where team-senas-redonda-12 won 36.7%. But -1.0% +/- 0.6 over the held-out teams (note 0219).
