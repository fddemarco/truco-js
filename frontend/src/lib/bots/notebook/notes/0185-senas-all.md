# 0185 senas-all

2026-12-29

## Hypothesis

Showing every card from the tres up instead of only the best one, a net of 32 units trained for 200,000 partidos beats its twin that shows only the best at least 52% head to head.

## Command

```
pnpm lab team deep --players 6 --init team-senas-redonda-7 --layer live-all --partidos 200000 --checks 1 --check-units 50 --mute 0.1 --price 3000 --price-every 30 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-ahorrativo-table@socio;local-caller-table@live;local-mentiroso-table@live;local-envidioso-table@socio;local-prolijo-table@live;local-maniac-table@live;local-faltero-table@liar;local-shover-table@socio;local-callado-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-ahorrativo-table@socio;reads-falta/90/local-caller-table@live;reads-falta/90/local-mentiroso-table@live;reads-falta/90/local-envidioso-table@socio;reads-falta/90/local-prolijo-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-faltero-table@liar;reads-falta/90/local-shover-table@socio;reads-falta/90/local-callado-table@live;team-senas-redonda-3;team-senas-redonda-6;team-senas-redonda-7' --seed 101 --state /mnt/project-files/bots-training/plan/senas-all.state.json --slug senas-all --hypothesis 'Showing every card from the tres up instead of only the best one, a net of 32 units trained for 200,000 partidos beats its twin that shows only the best at least 52% head to head.'
```

## Results

Gate: local-sheriff-table@live; checks: 50 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 88.2%             | +33.3% +/- 3.1   |
| 16      | 200,000          | 85.0%           | 0.30    | 87.4%             | +32.5% +/- 3.2   |

974 s.

## Verdict

Verdict: drop

Showing every good card gives 50.3% head to head against its twin and -0.8% +/- 0.8 held out (note 0195). More señas isn't what is missing: the champion itself loses only 2 to 3 points when it makes none.
