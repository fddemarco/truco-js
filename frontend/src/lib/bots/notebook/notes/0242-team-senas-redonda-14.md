# 0242 team-senas-redonda-14

2026-12-30

## Hypothesis

A third cycle, with each exploiter once among 33 rivals instead of three times: a fresh exploiter wins no more against it than against team-senas-redonda-13 (60.3%), and it is level again over the held-out teams with team-senas-redonda-9 (team-senas-redonda-13: -1.0%).

## Command

```
pnpm lab team deep --players 6 --init team-senas-redonda-13 --partidos 600000 --checks 4 --check-units 60 --price-every 15 --falta-gap 0.1 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-ahorrativo-table@socio;local-caller-table@live;local-mentiroso-table@live;local-envidioso-table@socio;local-prolijo-table@live;local-maniac-table@live;local-faltero-table@liar;local-shover-table@socio;local-callado-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-ahorrativo-table@socio;reads-falta/90/local-caller-table@live;reads-falta/90/local-mentiroso-table@live;reads-falta/90/local-envidioso-table@socio;reads-falta/90/local-prolijo-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-faltero-table@liar;reads-falta/90/local-shover-table@socio;reads-falta/90/local-callado-table@live;team-senas-redonda-6;team-senas-redonda-8;team-senas-redonda-9;planner:samples=4,share=0;planner:samples=6,share=0;br-greedy;br-12;br-13;team-senas-redonda-10;team-senas-redonda-12;team-senas-redonda-13' --seed 201 --state /mnt/project-files/bots-training/plan/team-senas-redonda-14.state.json --slug team-senas-redonda-14 --hypothesis 'A third cycle, with each exploiter once among 33 rivals instead of three times: a fresh exploiter wins no more against it than against team-senas-redonda-13 (60.3%), and it is level again over the held-out teams with team-senas-redonda-9 (team-senas-redonda-13: -1.0%).'
```

## Results

Gate: local-sheriff-table@live; checks: 60 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 80.6%             | +30.9% +/- 2.7   |
| 11      | 150,000          | 79.1%           | 0.28    | 79.7%             | +30.0% +/- 2.8   |
| 21      | 300,000          | 78.9%           | 0.28    | 80.5%             | +30.8% +/- 2.9   |
| 31      | 450,000          | 79.1%           | 0.28    | 79.9%             | +30.2% +/- 3.0   |
| 41      | 600,000          | 79.3%           | 0.29    | 80.1%             | +30.4% +/- 2.7   |

2529 s.

## Verdict

Verdict: keep

Level again over the held-out teams, +0.1% +/- 0.6 (note 0245), and as hard to exploit as team-senas-redonda-13: 60.1% (note 0244). 52.0% +/- 1.1 head to head against the champion. Promoted.
