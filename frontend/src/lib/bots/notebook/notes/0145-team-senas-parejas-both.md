# 0145 team-senas-parejas-both

2026-12-29

## Hypothesis

Every rule bot twice, as it is and with a bar of 90% for the falta, does as well as four variations.

## Command

```
pnpm lab team deep --players 4 --init team-senas-parejas-2 --share 0 --partidos 400000 --checks 2 --replay-share 0.5 --self 0.2 --batch 200 --price-every 6 --check-units 200 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-sheriff-table@alone;local-ahorrativo-table@liar;local-ahorrativo-table@socio;local-caller-table@live;local-mentiroso-table@live;local-envidioso-table@socio;local-prolijo-table@live;local-maniac-table@live;local-faltero-table@liar;local-shover-table@socio;local-callado-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-sheriff-table@alone;reads-falta/90/local-ahorrativo-table@liar;reads-falta/90/local-ahorrativo-table@socio;reads-falta/90/local-caller-table@live;reads-falta/90/local-mentiroso-table@live;reads-falta/90/local-envidioso-table@socio;reads-falta/90/local-prolijo-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-faltero-table@liar;reads-falta/90/local-shover-table@socio;reads-falta/90/local-callado-table@live;local-sheriff-table@live+local-prolijo-table@live;team-senas-parejas-2;team-senas-parejas;team-shared-parejas-2;planner:samples=4,share=0' --seed 73 --state /mnt/project-files/bots-training/falta/arm-both.state.json --slug team-senas-parejas-both --hypothesis 'Every rule bot twice, as it is and with a bar of 90% for the falta, does as well as four variations.'
```

## Results

Gate: local-sheriff-table@live; checks: 200 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 86.4%             | +29.5% +/- 1.5   |
| 3       | 200,000          | 79.7%           | 0.19    | 87.0%             | +30.1% +/- 1.6   |
| 7       | 400,000          | 80.5%           | 0.18    | 88.0%             | +31.1% +/- 1.5   |

417 s.

## Verdict

Verdict: keep

The best of the four mixes: faltas out of nothing halved (1.24 to 0.61 against socio), -0.2% +/- 0.8 over the held-out teams, +2.5% +/- 1.0 against readers it never met. One short run each.
