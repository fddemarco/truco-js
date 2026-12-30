# 0181 team-shared-parejas-3

2026-12-29

## Hypothesis

With 128 units and its rivals drawn evenly, the net that sees its team's cards gains at least 1% over the held-out teams on the current champion, and beats it head to head.

## Command

```
pnpm lab team deep --players 4 --init team-shared-parejas-2 --widen 128 --partidos 1400000 --checks 4 --check-units 100 --price-every 12 --pool 'local-sheriff-table@oracle;local-ahorrativo-table@oracle;local-caller-table@oracle;local-mentiroso-table@oracle;local-envidioso-table@oracle;local-prolijo-table@oracle;local-maniac-table@oracle;local-faltero-table@oracle;local-shover-table@oracle;local-callado-table@oracle;local-sheriff-table@live;local-mentiroso-table@live;local-shover-table@socio;reads-falta/90/local-sheriff-table@oracle;reads-falta/90/local-ahorrativo-table@oracle;reads-falta/90/local-caller-table@oracle;reads-falta/90/local-mentiroso-table@oracle;reads-falta/90/local-envidioso-table@oracle;reads-falta/90/local-prolijo-table@oracle;reads-falta/90/local-maniac-table@oracle;reads-falta/90/local-faltero-table@oracle;reads-falta/90/local-shover-table@oracle;reads-falta/90/local-callado-table@oracle;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-mentiroso-table@live;reads-falta/90/local-shover-table@socio;team-shared-parejas;team-shared-parejas-2;planner:samples=4,share=1;planner:samples=6,share=1' --seed 98 --state /mnt/project-files/bots-training/wide/team-shared-parejas-3.state.json --slug team-shared-parejas-3 --hypothesis 'With 128 units and its rivals drawn evenly, the net that sees its team'\''s cards gains at least 1% over the held-out teams on the current champion, and beats it head to head.'
```

## Results

Gate: local-sheriff-table@oracle; checks: 100 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 86.6%             | +28.9% +/- 2.4   |
| 25      | 350,000          | 86.6%           | 0.16    | 88.0%             | +30.3% +/- 2.3   |
| 49      | 700,000          | 87.4%           | 0.17    | 88.8%             | +31.1% +/- 2.1   |
| 73      | 1,050,000        | 88.5%           | 0.19    | 90.1%             | +32.4% +/- 2.2   |
| 98      | 1,400,000        | 90.7%           | 0.20    | 91.3%             | +33.7% +/- 2.3   |

6039 s.

## Verdict

Verdict: keep

Over the 2 v 2 champion that shares cards: +3.9% +/- 0.7 over the held-out teams and 69.5% head to head (note 0184).
