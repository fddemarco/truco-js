# 0157 team-senas-redonda-4

2026-12-29

## Hypothesis

With the search bot four times among its rivals, the net wins back at least half of the 8.5% it lost against it (note 0155), loses nothing over the other held-out teams, and sings no more faltas out of nothing than now.

## Command

```
pnpm lab team deep --players 6 --init team-senas-redonda-3 --share 0 --partidos 1200000 --checks 4 --replay-share 0.5 --self 0.2 --batch 200 --price-every 6 --check-units 200 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-sheriff-table@alone;local-ahorrativo-table@liar;local-ahorrativo-table@socio;local-caller-table@live;local-mentiroso-table@live;local-envidioso-table@socio;local-prolijo-table@live;local-maniac-table@live;local-faltero-table@liar;local-shover-table@socio;local-callado-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-sheriff-table@alone;reads-falta/90/local-ahorrativo-table@liar;reads-falta/90/local-ahorrativo-table@socio;reads-falta/90/local-caller-table@live;reads-falta/90/local-mentiroso-table@live;reads-falta/90/local-envidioso-table@socio;reads-falta/90/local-prolijo-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-faltero-table@liar;reads-falta/90/local-shover-table@socio;reads-falta/90/local-callado-table@live;local-sheriff-table@live+local-prolijo-table@live;team-senas-redonda-3;team-senas-redonda-2;team-senas-redonda;team-shared-redonda-2;planner:samples=3,share=0;planner:samples=4,share=0;planner:samples=6,share=0;reads-falta/90/planner:samples=4,share=0' --seed 75 --state /mnt/project-files/bots-training/falta/redonda-4.state.json --slug team-senas-redonda-4 --hypothesis 'With the search bot four times among its rivals, the net wins back at least half of the 8.5% it lost against it (note 0155), loses nothing over the other held-out teams, and sings no more faltas out of nothing than now.'
```

## Results

Gate: local-sheriff-table@live; checks: 200 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 85.1%             | +30.8% +/- 1.5   |
| 11      | 300,000          | 75.3%           | 0.24    | 84.7%             | +30.3% +/- 1.5   |
| 21      | 600,000          | 75.3%           | 0.25    | 85.1%             | +30.7% +/- 1.5   |
| 31      | 900,000          | 75.7%           | 0.25    | 84.3%             | +30.0% +/- 1.5   |
| 43      | 1,200,000        | 76.0%           | 0.26    | 84.7%             | +30.4% +/- 1.5   |

2696 s.

## Verdict

Verdict: drop

Not promoted: it wins back about half of what was lost against the search bot, and pays for it everywhere else (notes 0158-0160).
