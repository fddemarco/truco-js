# 0193 team-shared-redonda-5

2026-12-30

## Hypothesis

A long run with a falta that costs more the farther its tanto was gains at least 1% over the held-out teams on the champion (team-shared-redonda-2), beats it at least 55% head to head, and sings fewer faltas with less than 28.

## Command

```
pnpm lab team deep --players 6 --init team-shared-redonda-4 --partidos 1500000 --checks 4 --check-units 100 --price-every 12 --falta-gap 0.1 --pool 'local-sheriff-table@oracle;local-ahorrativo-table@oracle;local-caller-table@oracle;local-mentiroso-table@oracle;local-envidioso-table@oracle;local-prolijo-table@oracle;local-maniac-table@oracle;local-faltero-table@oracle;local-shover-table@oracle;local-callado-table@oracle;local-sheriff-table@live;local-shover-table@socio;reads-falta/90/local-sheriff-table@oracle;reads-falta/90/local-ahorrativo-table@oracle;reads-falta/90/local-caller-table@oracle;reads-falta/90/local-mentiroso-table@oracle;reads-falta/90/local-envidioso-table@oracle;reads-falta/90/local-prolijo-table@oracle;reads-falta/90/local-maniac-table@oracle;reads-falta/90/local-faltero-table@oracle;reads-falta/90/local-shover-table@oracle;reads-falta/90/local-callado-table@oracle;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-shover-table@socio;team-shared-redonda-2;team-shared-redonda-3;team-shared-redonda-4;team-senas-redonda-6;team-senas-redonda-7' --seed 111 --state /mnt/project-files/bots-training/plan/team-shared-redonda-5.state.json --slug team-shared-redonda-5 --hypothesis 'A long run with a falta that costs more the farther its tanto was gains at least 1% over the held-out teams on the champion (team-shared-redonda-2), beats it at least 55% head to head, and sings fewer faltas with less than 28.'
```

## Results

Gate: local-sheriff-table@oracle; checks: 100 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 88.3%             | +34.0% +/- 2.2   |
| 43      | 375,200          | 87.4%           | 0.31    | 88.6%             | +34.3% +/- 2.1   |
| 89      | 750,000          | 88.1%           | 0.34    | 88.8%             | +34.5% +/- 2.3   |
| 129     | 1,125,200        | 88.4%           | 0.36    | 89.6%             | +35.3% +/- 2.2   |
| 168     | 1,500,000        | 88.8%           | 0.38    | 89.8%             | +35.5% +/- 2.2   |

10302 s.

## Verdict

Verdict: iterate

60.5% +/- 1.0 head to head against the champion, +1.0% +/- 0.4 over the pool and fewer faltas, but -7.8% +/- 2.2 against the search bot, which was left out of its rivals to go faster. A round with it back is the next note.
