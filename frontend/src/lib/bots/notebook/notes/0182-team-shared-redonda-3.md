# 0182 team-shared-redonda-3

2026-12-29

## Hypothesis

With 128 units and its rivals drawn evenly, the net that sees its team's cards gains at least 1% over the held-out teams on the current champion, and beats it head to head.

## Command

```
pnpm lab team deep --players 6 --init team-shared-redonda-2 --widen 128 --partidos 1400000 --checks 4 --check-units 100 --price-every 12 --pool 'local-sheriff-table@oracle;local-ahorrativo-table@oracle;local-caller-table@oracle;local-mentiroso-table@oracle;local-envidioso-table@oracle;local-prolijo-table@oracle;local-maniac-table@oracle;local-faltero-table@oracle;local-shover-table@oracle;local-callado-table@oracle;local-sheriff-table@live;local-mentiroso-table@live;local-shover-table@socio;reads-falta/90/local-sheriff-table@oracle;reads-falta/90/local-ahorrativo-table@oracle;reads-falta/90/local-caller-table@oracle;reads-falta/90/local-mentiroso-table@oracle;reads-falta/90/local-envidioso-table@oracle;reads-falta/90/local-prolijo-table@oracle;reads-falta/90/local-maniac-table@oracle;reads-falta/90/local-faltero-table@oracle;reads-falta/90/local-shover-table@oracle;reads-falta/90/local-callado-table@oracle;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-mentiroso-table@live;reads-falta/90/local-shover-table@socio;team-shared-redonda;team-shared-redonda-2;planner:samples=4,share=1;planner:samples=6,share=1' --seed 98 --state /mnt/project-files/bots-training/wide/team-shared-redonda-3.state.json --slug team-shared-redonda-3 --hypothesis 'With 128 units and its rivals drawn evenly, the net that sees its team'\''s cards gains at least 1% over the held-out teams on the current champion, and beats it head to head.'
```

## Results

Stopped at 720,000 of the 1,400,000 partidos, to use the time against stronger rivals (note 0183). The net is the one saved at 700,000.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 90.7%             | +32.6% +/- 2.5   |
| 38      | 350,000          | 90.4%           | 0.28    | 91.6%             | +33.4% +/- 2.2   |
| 77      | 700,000          | 90.9%           | 0.29    | 92.4%             | +34.3% +/- 2.3   |

## Verdict

Verdict: iterate

Half of the run: 56.6% head to head against the champion, but -0.4% +/- 0.7 over the held-out teams (note 0187). Goes on from here in notes 0183 and 0193.
