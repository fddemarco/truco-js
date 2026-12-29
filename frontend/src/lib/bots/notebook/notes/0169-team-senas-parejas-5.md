# 0169 team-senas-parejas-5

2026-12-29

## Hypothesis

With 128 units and its rivals drawn evenly, the net gains over the held-out teams on the current champion, and beats it at least 57% head to head.

## Command

```
pnpm lab team deep --players 4 --init team-senas-parejas-4 --widen 128 --share 0 --partidos 1600000 --checks 4 --replay-share 0.5 --pfsp 0 --self 0.2 --mixed 0.1 --mute 0.15 --batch 400 --price-every 12 --check-units 100 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-sheriff-table@alone;local-ahorrativo-table@liar;local-ahorrativo-table@socio;local-caller-table@live;local-mentiroso-table@live;local-envidioso-table@socio;local-prolijo-table@live;local-maniac-table@live;local-faltero-table@liar;local-shover-table@socio;local-callado-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-sheriff-table@alone;reads-falta/90/local-ahorrativo-table@liar;reads-falta/90/local-ahorrativo-table@socio;reads-falta/90/local-caller-table@live;reads-falta/90/local-mentiroso-table@live;reads-falta/90/local-envidioso-table@socio;reads-falta/90/local-prolijo-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-faltero-table@liar;reads-falta/90/local-shover-table@socio;reads-falta/90/local-callado-table@live;team-senas-parejas;team-senas-parejas-2;team-senas-parejas-3;team-senas-parejas-4;planner:samples=4,share=0;planner:samples=6,share=0' --seed 97 --state /mnt/project-files/bots-training/wide/team-senas-parejas-5.state.json --slug team-senas-parejas-5 --hypothesis 'With 128 units and its rivals drawn evenly, the net gains over the held-out teams on the current champion, and beats it at least 57% head to head.'
```

## Results

Gate: local-sheriff-table@live; checks: 100 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 87.9%             | +34.0% +/- 1.9   |
| 26      | 400,000          | 85.8%           | 0.21    | 87.4%             | +33.5% +/- 2.0   |
| 52      | 800,000          | 86.2%           | 0.22    | 87.8%             | +33.9% +/- 1.9   |
| 78      | 1,200,000        | 86.5%           | 0.23    | 88.3%             | +34.4% +/- 1.9   |
| 104     | 1,600,000        | 86.9%           | 0.24    | 88.6%             | +34.7% +/- 1.8   |

6371 s.

## Verdict

Verdict: keep

Refuted on one number, promoted all the same: +2.2% +/- 0.5 over the held-out teams and 55.5% head to head, not 57%.
