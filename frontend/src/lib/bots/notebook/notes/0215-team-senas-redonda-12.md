# 0215 team-senas-redonda-12

2026-12-30

## Hypothesis

With the net trained only to beat it (br-greedy, note 0213) among its rivals, the champion wins at least 50% against it (team-senas-redonda-9: 25.3%), and loses no more than 0.5% over the held-out teams.

## Command

```
pnpm lab team deep --players 6 --init team-senas-redonda-9 --partidos 600000 --checks 4 --check-units 60 --price-every 15 --falta-gap 0.1 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-ahorrativo-table@socio;local-caller-table@live;local-mentiroso-table@live;local-envidioso-table@socio;local-prolijo-table@live;local-maniac-table@live;local-faltero-table@liar;local-shover-table@socio;local-callado-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-ahorrativo-table@socio;reads-falta/90/local-caller-table@live;reads-falta/90/local-mentiroso-table@live;reads-falta/90/local-envidioso-table@socio;reads-falta/90/local-prolijo-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-faltero-table@liar;reads-falta/90/local-shover-table@socio;reads-falta/90/local-callado-table@live;team-senas-redonda-6;team-senas-redonda-8;team-senas-redonda-9;planner:samples=4,share=0;planner:samples=6,share=0;br-greedy;br-greedy;br-greedy;team-senas-redonda-10' --seed 181 --state /mnt/project-files/bots-training/plan/team-senas-redonda-12.state.json --slug team-senas-redonda-12 --hypothesis 'With the net trained only to beat it (br-greedy, note 0213) among its rivals, the champion wins at least 50% against it (team-senas-redonda-9: 25.3%), and loses no more than 0.5% over the held-out teams.'
```

## Results

Gate: local-sheriff-table@live; checks: 60 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 78.5%             | +23.4% +/- 2.9   |
| 10      | 150,000          | 80.5%           | 0.26    | 80.7%             | +25.6% +/- 2.6   |
| 21      | 300,000          | 81.6%           | 0.26    | 82.9%             | +27.8% +/- 3.0   |
| 32      | 450,000          | 82.7%           | 0.27    | 84.3%             | +29.2% +/- 2.9   |
| 43      | 600,000          | 83.1%           | 0.27    | 84.0%             | +28.9% +/- 2.9   |

2650 s.

## Verdict

Verdict: keep

75.7% +/- 1.1 against br-greedy, where team-senas-redonda-9 won 24.9%, and 76.4% against br-sampled, which it never met. Over the held-out teams, see its note of fresh deals. A fresh exploiter still finds something: note br-12.
