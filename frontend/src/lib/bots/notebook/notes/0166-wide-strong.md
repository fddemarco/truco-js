# 0166 wide-strong

2026-12-29

## Hypothesis

Mostly against strong rivals (itself, the earlier nets, the search bot), the wide net beats team-senas-redonda-3 head to head by more than with an even mix, and loses nothing over the held-out teams.

## Command

```
pnpm lab team deep --players 6 --init team-senas-redonda-5 --share 0 --partidos 300000 --checks 1 --replay-share 0.5 --pfsp 2 --self 0.4 --mixed 0.1 --mute 0.15 --batch 400 --price-every 12 --check-units 100 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-sheriff-table@alone;local-ahorrativo-table@liar;local-ahorrativo-table@socio;local-caller-table@live;local-mentiroso-table@live;local-envidioso-table@socio;local-prolijo-table@live;local-maniac-table@live;local-faltero-table@liar;local-shover-table@socio;local-callado-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-sheriff-table@alone;reads-falta/90/local-ahorrativo-table@liar;reads-falta/90/local-ahorrativo-table@socio;reads-falta/90/local-caller-table@live;reads-falta/90/local-mentiroso-table@live;reads-falta/90/local-envidioso-table@socio;reads-falta/90/local-prolijo-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-faltero-table@liar;reads-falta/90/local-shover-table@socio;reads-falta/90/local-callado-table@live;team-senas-redonda-3;team-senas-redonda-4;team-senas-redonda-5;planner:samples=4,share=0;planner:samples=6,share=0' --seed 95 --state /mnt/project-files/bots-training/wide/strong.state.json --slug wide-strong --hypothesis 'Mostly against strong rivals (itself, the earlier nets, the search bot), the wide net beats team-senas-redonda-3 head to head by more than with an even mix, and loses nothing over the held-out teams.'
```

## Results

Gate: local-sheriff-table@live; checks: 100 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 86.1%             | +30.8% +/- 2.3   |
| 27      | 300,000          | 75.2%           | 0.26    | 84.2%             | +28.9% +/- 2.4   |

1661 s.

## Verdict

Verdict: drop

Worse: -2.7% +/- 0.7 held out for 56.2% head to head (note 0167).
