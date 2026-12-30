# 0205 team-senas-redonda-9

2026-12-30

## Hypothesis

With the search bot back among its rivals, as in note 0203, the net gains at least 1% over the held-out teams on team-senas-redonda-6, the champion, and beats it at least 55% head to head.

## Command

```
pnpm lab team deep --players 6 --init team-senas-redonda-8 --partidos 500000 --checks 3 --check-units 60 --price-every 15 --falta-gap 0.1 --lr 0.0004 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-ahorrativo-table@socio;local-caller-table@live;local-mentiroso-table@live;local-envidioso-table@socio;local-prolijo-table@live;local-maniac-table@live;local-faltero-table@liar;local-shover-table@socio;local-callado-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-ahorrativo-table@socio;reads-falta/90/local-caller-table@live;reads-falta/90/local-mentiroso-table@live;reads-falta/90/local-envidioso-table@socio;reads-falta/90/local-prolijo-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-faltero-table@liar;reads-falta/90/local-shover-table@socio;reads-falta/90/local-callado-table@live;team-senas-redonda-3;team-senas-redonda-5;team-senas-redonda-6;team-senas-redonda-7;team-senas-redonda-8;planner:samples=4,share=0;planner:samples=6,share=0;planner:samples=8,share=0;reads-falta/90/planner:samples=4,share=0' --seed 141 --state /mnt/project-files/bots-training/plan/team-senas-redonda-9.state.json --slug team-senas-redonda-9 --hypothesis 'With the search bot back among its rivals, as in note 0203, the net gains at least 1% over the held-out teams on team-senas-redonda-6, the champion, and beats it at least 55% head to head.'
```

## Results

Gate: local-sheriff-table@live; checks: 60 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 83.3%             | +31.3% +/- 3.1   |
| 15      | 166,800          | 82.7%           | 0.26    | 82.7%             | +30.7% +/- 3.4   |
| 24      | 333,600          | 82.5%           | 0.26    | 83.1%             | +31.0% +/- 3.0   |
| 33      | 500,000          | 83.1%           | 0.26    | 83.2%             | +31.1% +/- 3.1   |

2043 s.

## Verdict

Verdict: iterate

Not a champion by the rule: 52.8% +/- 1.0 head to head and -0.1% +/- 0.6 over the held-out teams. Against sheriff it sings 37 to 44% fewer faltas with less than 28 than the champion. Promoted all the same, by Franco's choice: no weaker, and fewer coin flips.
