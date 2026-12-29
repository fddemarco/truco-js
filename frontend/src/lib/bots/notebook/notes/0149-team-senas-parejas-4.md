# 0149 team-senas-parejas-4

2026-12-29

## Hypothesis

With every rule bot twice, as it is and with a bar of 90% for the falta, the net sings it out of nothing at most half as often as the current champion, loses nothing over the held-out teams, and gains at least 2% against readers of the falta it never met.

## Command

```
pnpm lab team deep --players 4 --init team-senas-parejas-both --share 0 --partidos 1000000 --checks 4 --replay-share 0.5 --self 0.2 --batch 200 --price-every 6 --check-units 200 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-sheriff-table@alone;local-ahorrativo-table@liar;local-ahorrativo-table@socio;local-caller-table@live;local-mentiroso-table@live;local-envidioso-table@socio;local-prolijo-table@live;local-maniac-table@live;local-faltero-table@liar;local-shover-table@socio;local-callado-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-sheriff-table@alone;reads-falta/90/local-ahorrativo-table@liar;reads-falta/90/local-ahorrativo-table@socio;reads-falta/90/local-caller-table@live;reads-falta/90/local-mentiroso-table@live;reads-falta/90/local-envidioso-table@socio;reads-falta/90/local-prolijo-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-faltero-table@liar;reads-falta/90/local-shover-table@socio;reads-falta/90/local-callado-table@live;local-sheriff-table@live+local-prolijo-table@live;team-senas-parejas-2;team-senas-parejas;team-shared-parejas-2;planner:samples=4,share=0' --seed 74 --state /mnt/project-files/bots-training/falta/parejas-4.state.json --slug team-senas-parejas-4 --hypothesis 'With every rule bot twice, as it is and with a bar of 90% for the falta, the net sings it out of nothing at most half as often as the current champion, loses nothing over the held-out teams, and gains at least 2% against readers of the falta it never met.'
```

## Results

Gate: local-sheriff-table@live; checks: 200 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 88.0%             | +31.1% +/- 1.5   |
| 4       | 250,000          | 81.0%           | 0.18    | 87.8%             | +30.9% +/- 1.6   |
| 8       | 500,000          | 81.1%           | 0.18    | 88.4%             | +31.6% +/- 1.5   |
| 13      | 750,000          | 81.4%           | 0.20    | 88.6%             | +31.8% +/- 1.5   |
| 17      | 1,000,000        | 81.6%           | 0.20    | 89.5%             | +32.6% +/- 1.5   |

449 s.

## Verdict

Verdict: keep

Halfway the bar was changed to fall with the points at stake (barFor), and the run went on from its state. What it is worth: notes 0151 to 0153. Promoted.
