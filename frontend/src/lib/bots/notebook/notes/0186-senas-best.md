# 0186 senas-best

2026-12-29

## Hypothesis

Showing every card from the tres up instead of only the best one, a net of 32 units trained for 200,000 partidos beats its twin that shows only the best at least 52% head to head.

## Command

```
pnpm lab team deep --players 6 --init team-senas-redonda-7 --layer live --partidos 200000 --checks 1 --check-units 50 --mute 0.1 --price 3000 --price-every 30 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-ahorrativo-table@socio;local-caller-table@live;local-mentiroso-table@live;local-envidioso-table@socio;local-prolijo-table@live;local-maniac-table@live;local-faltero-table@liar;local-shover-table@socio;local-callado-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-ahorrativo-table@socio;reads-falta/90/local-caller-table@live;reads-falta/90/local-mentiroso-table@live;reads-falta/90/local-envidioso-table@socio;reads-falta/90/local-prolijo-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-faltero-table@liar;reads-falta/90/local-shover-table@socio;reads-falta/90/local-callado-table@live;team-senas-redonda-3;team-senas-redonda-6;team-senas-redonda-7' --seed 101 --state /mnt/project-files/bots-training/plan/senas-best.state.json --slug senas-best --hypothesis 'Showing every card from the tres up instead of only the best one, a net of 32 units trained for 200,000 partidos beats its twin that shows only the best at least 52% head to head.'
```

## Results

Gate: local-sheriff-table@live; checks: 50 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 87.5%             | +32.6% +/- 3.1   |
| 16      | 200,000          | 84.9%           | 0.30    | 86.7%             | +31.7% +/- 3.1   |

950 s.

## Verdict

Verdict: drop

The control twin of notes 0185, 0188, 0189 and 0191.
