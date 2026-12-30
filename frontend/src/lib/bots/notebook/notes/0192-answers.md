# 0192 answers

2026-12-30

## Hypothesis

Remembering how the rivals answer its trucos and envidos, also when that ends the mano, the small net wins at least 0.5% more over rule bots it never met than its twin falta-gap-mild, and no less head to head.

## Command

```
pnpm lab team deep --players 6 --init team-senas-redonda-7 --layer live --partidos 200000 --checks 1 --check-units 50 --mute 0.1 --price 3000 --price-every 30 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-ahorrativo-table@socio;local-caller-table@live;local-mentiroso-table@live;local-envidioso-table@socio;local-prolijo-table@live;local-maniac-table@live;local-faltero-table@liar;local-shover-table@socio;local-callado-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-ahorrativo-table@socio;reads-falta/90/local-caller-table@live;reads-falta/90/local-mentiroso-table@live;reads-falta/90/local-envidioso-table@socio;reads-falta/90/local-prolijo-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-faltero-table@liar;reads-falta/90/local-shover-table@socio;reads-falta/90/local-callado-table@live;team-senas-redonda-3;team-senas-redonda-6;team-senas-redonda-7' --seed 101 --falta-gap 0.1 --answers 1 --state /mnt/project-files/bots-training/plan/answers.state.json --slug answers --hypothesis 'Remembering how the rivals answer its trucos and envidos, also when that ends the mano, the small net wins at least 0.5% more over rule bots it never met than its twin falta-gap-mild, and no less head to head.'
```

## Results

Gate: local-sheriff-table@live; checks: 50 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 87.5%             | +32.6% +/- 3.1   |
| 6       | 200,000          | 84.9%           | 0.30    | 86.9%             | +32.0% +/- 3.3   |

343 s.

## Verdict

Verdict: drop

Over nine teams it never met -0.1% +/- 0.3, and 49.6% +/- 1.0 head to head, against note 0191's net. The code was taken out.
