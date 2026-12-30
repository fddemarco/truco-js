# 0210 team-shared-redonda-7

2026-12-30

## Hypothesis

With the nets with señas among its rivals, team-senas-redonda-10 twice, it wins at least 60% against that one (team-shared-redonda-6: 50.6%) and loses nothing over the held-out teams.

## Command

```
pnpm lab team deep --players 6 --init team-shared-redonda-6 --partidos 400000 --checks 3 --check-units 60 --price-every 15 --falta-gap 0.1 --lr 0.0004 --pool 'local-sheriff-table@oracle;local-ahorrativo-table@oracle;local-caller-table@oracle;local-mentiroso-table@oracle;local-envidioso-table@oracle;local-prolijo-table@oracle;local-maniac-table@oracle;local-faltero-table@oracle;local-shover-table@oracle;local-callado-table@oracle;local-sheriff-table@live;local-shover-table@socio;reads-falta/90/local-sheriff-table@oracle;reads-falta/90/local-ahorrativo-table@oracle;reads-falta/90/local-caller-table@oracle;reads-falta/90/local-mentiroso-table@oracle;reads-falta/90/local-envidioso-table@oracle;reads-falta/90/local-prolijo-table@oracle;reads-falta/90/local-maniac-table@oracle;reads-falta/90/local-faltero-table@oracle;reads-falta/90/local-shover-table@oracle;reads-falta/90/local-callado-table@oracle;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-shover-table@socio;team-shared-redonda-2;team-shared-redonda-3;team-shared-redonda-4;team-shared-redonda-5;team-shared-redonda-6;team-senas-redonda-6;team-senas-redonda-9;team-senas-redonda-10;team-senas-redonda-10;planner:samples=4,share=1;planner:samples=6,share=1;planner:samples=8,share=1;reads-falta/90/planner:samples=4,share=1' --seed 171 --state /mnt/project-files/bots-training/plan/team-shared-redonda-7.state.json --slug team-shared-redonda-7 --hypothesis 'With the nets with señas among its rivals, team-senas-redonda-10 twice, it wins at least 60% against that one (team-shared-redonda-6: 50.6%) and loses nothing over the held-out teams.'
```

## Results

Gate: local-sheriff-table@oracle; checks: 60 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 85.3%             | +38.0% +/- 2.7   |
| 19      | 133,600          | 85.0%           | 0.38    | 86.2%             | +38.9% +/- 2.8   |
| 40      | 266,800          | 85.5%           | 0.38    | 85.6%             | +38.3% +/- 2.8   |
| 59      | 400,000          | 85.8%           | 0.39    | 86.4%             | +39.1% +/- 2.9   |

3671 s.

## Verdict

Verdict: keep

Closes the hole: 70.3% +/- 1.1 against team-senas-redonda-10, where team-shared-redonda-6 won 50.6%, and 52.4% +/- 1.0 against team-shared-redonda-6. Promoted.
