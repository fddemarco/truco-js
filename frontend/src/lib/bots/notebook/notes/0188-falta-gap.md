# 0188 falta-gap

2026-12-29

## Hypothesis

Losing a wanted falta costs more the farther the tanto was: the small net loses fewer faltas with 27 or less than its twin senas-best, and no more than 1% of its partidos over the held-out teams.

## Command

```
pnpm lab team deep --players 6 --init team-senas-redonda-7 --layer live --partidos 200000 --checks 1 --check-units 50 --mute 0.1 --price 3000 --price-every 30 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-ahorrativo-table@socio;local-caller-table@live;local-mentiroso-table@live;local-envidioso-table@socio;local-prolijo-table@live;local-maniac-table@live;local-faltero-table@liar;local-shover-table@socio;local-callado-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-ahorrativo-table@socio;reads-falta/90/local-caller-table@live;reads-falta/90/local-mentiroso-table@live;reads-falta/90/local-envidioso-table@socio;reads-falta/90/local-prolijo-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-faltero-table@liar;reads-falta/90/local-shover-table@socio;reads-falta/90/local-callado-table@live;team-senas-redonda-3;team-senas-redonda-6;team-senas-redonda-7' --seed 101 --falta-gap 0.3 --state /mnt/project-files/bots-training/plan/falta-gap.state.json --slug falta-gap --hypothesis 'Losing a wanted falta costs more the farther the tanto was: the small net loses fewer faltas with 27 or less than its twin senas-best, and no more than 1% of its partidos over the held-out teams.'
```

## Results

Gate: local-sheriff-table@live; checks: 50 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 87.5%             | +32.6% +/- 3.1   |
| 14      | 200,000          | 84.8%           | 0.30    | 87.1%             | +32.2% +/- 3.0   |

867 s.

## Verdict

Verdict: iterate

Does what it is for: about 70% fewer faltas with less than 28 and 65% fewer lost by 4 or more. But it wins 45.6% +/- 1.3 against its twin and accepts more faltas from another net. A third of the penalty is note 0191.
