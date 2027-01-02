# 0182 team-shared-full-table-3

2026-12-29

## Hypothesis

With 128 units and its rivals drawn evenly, the net that sees its team's cards gains at least 1% over the held-out teams on the current champion, and beats it head to head.

## Command

```
pnpm lab team deep --players 6 --init team-shared-full-table-2 --widen 128 --matches 1400000 --checks 4 --check-units 100 --price-every 12 --pool 'local-sheriff-table@oracle;local-thrifty-table@oracle;local-caller-table@oracle;local-bluffer-table@oracle;local-envido-lover-table@oracle;local-tidy-table@oracle;local-maniac-table@oracle;local-falta-lover-table@oracle;local-shover-table@oracle;local-quiet-table@oracle;local-sheriff-table@live;local-bluffer-table@live;local-shover-table@partner;reads-falta/90/local-sheriff-table@oracle;reads-falta/90/local-thrifty-table@oracle;reads-falta/90/local-caller-table@oracle;reads-falta/90/local-bluffer-table@oracle;reads-falta/90/local-envido-lover-table@oracle;reads-falta/90/local-tidy-table@oracle;reads-falta/90/local-maniac-table@oracle;reads-falta/90/local-falta-lover-table@oracle;reads-falta/90/local-shover-table@oracle;reads-falta/90/local-quiet-table@oracle;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-bluffer-table@live;reads-falta/90/local-shover-table@partner;team-shared-full-table;team-shared-full-table-2;planner:samples=4,share=1;planner:samples=6,share=1' --seed 98 --state /mnt/project-files/bots-training/wide/team-shared-full-table-3.state.json --slug team-shared-full-table-3 --hypothesis 'With 128 units and its rivals drawn evenly, the net that sees its team'\''s cards gains at least 1% over the held-out teams on the current champion, and beats it head to head.'
```

## Results

Stopped at 720,000 of the 1,400,000 matches, to use the time against stronger rivals (note 0183). The net is the one saved at 700,000.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 90.7%             | +32.6% +/- 2.5   |
| 38      | 350,000         | 90.4%           | 0.28    | 91.6%             | +33.4% +/- 2.2   |
| 77      | 700,000         | 90.9%           | 0.29    | 92.4%             | +34.3% +/- 2.3   |

## Verdict

Verdict: iterate

Half of the run: 56.6% head to head against the champion, but -0.4% +/- 0.7 over the held-out teams (note 0187). Goes on from here in notes 0183 and 0193.
