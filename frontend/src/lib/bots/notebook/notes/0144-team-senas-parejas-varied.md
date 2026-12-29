# 0144 team-senas-parejas-varied

2026-12-29

## Hypothesis

Rule bots that are another of four each partido (their own answer to a falta, or a bar of 50, 75 or 90% of winning it) make the net sing it out of nothing at most half as often, and it loses nothing over the held-out teams.

## Command

```
pnpm lab team deep --players 4 --init team-senas-parejas-2 --share 0 --partidos 400000 --checks 2 --replay-share 0.5 --self 0.2 --batch 200 --price-every 6 --check-units 200 --pool 'varied/local-sheriff-table@liar;varied/local-sheriff-table@live;varied/local-sheriff-table@alone;varied/local-ahorrativo-table@liar;varied/local-ahorrativo-table@socio;varied/local-caller-table@live;varied/local-mentiroso-table@live;varied/local-envidioso-table@socio;varied/local-prolijo-table@live;varied/local-maniac-table@live;varied/local-faltero-table@liar;varied/local-shover-table@socio;varied/local-callado-table@live;local-sheriff-table@live+local-prolijo-table@live;team-senas-parejas-2;team-senas-parejas;team-shared-parejas-2;planner:samples=4,share=0' --seed 73 --state /mnt/project-files/bots-training/falta/arm-varied.state.json --slug team-senas-parejas-varied --hypothesis 'Rule bots that are another of four each partido (their own answer to a falta, or a bar of 50, 75 or 90% of winning it) make the net sing it out of nothing at most half as often, and it loses nothing over the held-out teams.'
```

## Results

Gate: local-sheriff-table@live; checks: 200 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 84.3%             | +31.5% +/- 1.5   |
| 3       | 200,000          | 77.1%           | 0.20    | 84.4%             | +31.7% +/- 1.7   |
| 7       | 400,000          | 78.5%           | 0.19    | 85.8%             | +33.0% +/- 1.6   |

435 s.

## Verdict

Verdict: drop

Faltas out of nothing halved (1.24 to 0.61 against socio), but -3.3% +/- 0.8 over the held-out teams and nothing gained against readers it never met.
