# 0191 falta-gap-mild

2026-12-29

## Hypothesis

A third of the falta penalty (0.1) still cuts the faltas sung with less than 28 by at least 40% against the twin senas-best, and wins at least 48.5% against it head to head.

## Command

```
pnpm lab team deep --players 6 --init team-senas-redonda-7 --layer live --partidos 200000 --checks 1 --check-units 50 --mute 0.1 --price 3000 --price-every 30 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-ahorrativo-table@socio;local-caller-table@live;local-mentiroso-table@live;local-envidioso-table@socio;local-prolijo-table@live;local-maniac-table@live;local-faltero-table@liar;local-shover-table@socio;local-callado-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-ahorrativo-table@socio;reads-falta/90/local-caller-table@live;reads-falta/90/local-mentiroso-table@live;reads-falta/90/local-envidioso-table@socio;reads-falta/90/local-prolijo-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-faltero-table@liar;reads-falta/90/local-shover-table@socio;reads-falta/90/local-callado-table@live;team-senas-redonda-3;team-senas-redonda-6;team-senas-redonda-7' --seed 101 --falta-gap 0.1 --state /mnt/project-files/bots-training/plan/falta-gap-mild.state.json --slug falta-gap-mild --hypothesis 'A third of the falta penalty (0.1) still cuts the faltas sung with less than 28 by at least 40% against the twin senas-best, and wins at least 48.5% against it head to head.'
```

## Results

Gate: local-sheriff-table@live; checks: 50 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 87.5%             | +32.6% +/- 3.1   |
| 10      | 200,000          | 85.0%           | 0.30    | 88.1%             | +33.2% +/- 3.3   |

614 s.

## Verdict

Verdict: keep

22 to 36% fewer faltas with less than 28 (not the 40% predicted), 49.2% +/- 1.2 head to head against its twin, and gains of 1.7% and 1.0% over two of three rule bots. Used in the long runs (notes 0193, 0194).
