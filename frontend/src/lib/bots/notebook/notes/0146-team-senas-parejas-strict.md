# 0146 team-senas-parejas-strict

2026-12-29

## Hypothesis

With only rule bots that want a falta from 90%, the net learns that everybody folds: it sings more of them with little tanto than with four variations.

## Command

```
pnpm lab team deep --players 4 --init team-senas-parejas-2 --share 0 --partidos 400000 --checks 2 --replay-share 0.5 --self 0.2 --batch 200 --price-every 6 --check-units 200 --pool 'reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-sheriff-table@alone;reads-falta/90/local-ahorrativo-table@liar;reads-falta/90/local-ahorrativo-table@socio;reads-falta/90/local-caller-table@live;reads-falta/90/local-mentiroso-table@live;reads-falta/90/local-envidioso-table@socio;reads-falta/90/local-prolijo-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-faltero-table@liar;reads-falta/90/local-shover-table@socio;reads-falta/90/local-callado-table@live;local-sheriff-table@live+local-prolijo-table@live;team-senas-parejas-2;team-senas-parejas;team-shared-parejas-2;planner:samples=4,share=0' --seed 73 --state /mnt/project-files/bots-training/falta/arm-strict.state.json --slug team-senas-parejas-strict --hypothesis 'With only rule bots that want a falta from 90%, the net learns that everybody folds: it sings more of them with little tanto than with four variations.'
```

## Results

Gate: local-sheriff-table@live; checks: 200 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 83.2%             | +30.5% +/- 1.6   |
| 4       | 200,000          | 77.4%           | 0.19    | 85.6%             | +32.9% +/- 1.6   |
| 7       | 400,000          | 78.5%           | 0.18    | 84.2%             | +31.5% +/- 1.6   |

439 s.

## Verdict

Verdict: drop

Refuted the other way: it sings the fewest faltas (0.36 against socio), but plays worse against everybody else, -5.3% +/- 0.9 over the held-out teams.
