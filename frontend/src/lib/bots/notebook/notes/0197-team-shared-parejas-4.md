# 0197 team-shared-parejas-4

2026-12-30

## Hypothesis

A short round with a falta that costs more the farther its tanto was sings no more faltas out of nothing than the champion (team-shared-parejas-2) and keeps the gains of team-shared-parejas-3: within 0.5% over the held-out teams and at least 49% head to head.

## Command

```
pnpm lab team deep --players 4 --init team-shared-parejas-3 --partidos 400000 --checks 2 --check-units 100 --price-every 12 --falta-gap 0.1 --pool 'local-sheriff-table@oracle;local-ahorrativo-table@oracle;local-caller-table@oracle;local-mentiroso-table@oracle;local-envidioso-table@oracle;local-prolijo-table@oracle;local-maniac-table@oracle;local-faltero-table@oracle;local-shover-table@oracle;local-callado-table@oracle;local-sheriff-table@live;local-shover-table@socio;reads-falta/90/local-sheriff-table@oracle;reads-falta/90/local-ahorrativo-table@oracle;reads-falta/90/local-caller-table@oracle;reads-falta/90/local-mentiroso-table@oracle;reads-falta/90/local-envidioso-table@oracle;reads-falta/90/local-prolijo-table@oracle;reads-falta/90/local-maniac-table@oracle;reads-falta/90/local-faltero-table@oracle;reads-falta/90/local-shover-table@oracle;reads-falta/90/local-callado-table@oracle;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-shover-table@socio;team-shared-parejas-2;team-shared-parejas-3;team-senas-parejas-5' --seed 121 --state /mnt/project-files/bots-training/plan/team-shared-parejas-4.state.json --slug team-shared-parejas-4 --hypothesis 'A short round with a falta that costs more the farther its tanto was sings no more faltas out of nothing than the champion (team-shared-parejas-2) and keeps the gains of team-shared-parejas-3: within 0.5% over the held-out teams and at least 49% head to head.'
```

## Results

Gate: local-sheriff-table@oracle; checks: 100 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 88.6%             | +31.9% +/- 2.3   |
| 15      | 200,000          | 88.5%           | 0.21    | 88.7%             | +32.0% +/- 2.4   |
| 28      | 400,000          | 89.2%           | 0.23    | 89.6%             | +32.9% +/- 2.3   |

1742 s.

## Verdict

Verdict: keep

56.8% +/- 1.3 head to head against the net it started from and 0.0% +/- 0.5 over five rule teams. Promoted.
