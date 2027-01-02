# 0183 team-shared-full-table-4

2026-12-29

## Hypothesis

An hour more against stronger and varied rivals (seven rule bots with and without the falta reader, eight nets and four search bots, drawn evenly) gains over the held-out teams on team-shared-full-table-2 and beats it at least 57% head to head.

## Command

```
pnpm lab team deep --players 6 --init team-shared-full-table-3 --minutes 60 --checks 3 --check-units 100 --price-every 12 --pool 'local-sheriff-table@oracle;local-thrifty-table@oracle;local-caller-table@oracle;local-maniac-table@oracle;local-envido-lover-table@oracle;local-falta-lover-table@oracle;local-sheriff-table@live;reads-falta/90/local-sheriff-table@oracle;reads-falta/90/local-thrifty-table@oracle;reads-falta/90/local-caller-table@oracle;reads-falta/90/local-maniac-table@oracle;reads-falta/90/local-envido-lover-table@oracle;reads-falta/90/local-falta-lover-table@oracle;reads-falta/90/local-sheriff-table@live;team-shared-full-table;team-shared-full-table-2;team-shared-full-table-3;team-signals-full-table-3;team-signals-full-table-5;team-signals-full-table-6;team-signals-full-table-7;wide-strong;planner:samples=4,share=1;planner:samples=8,share=1;planner:samples=6,share=0;reads-falta/90/planner:samples=4,share=1' --seed 99 --state /mnt/project-files/bots-training/wide/team-shared-full-table-4.state.json --slug team-shared-full-table-4 --hypothesis 'An hour more against stronger and varied rivals (seven rule bots with and without the falta reader, eight nets and four search bots, drawn evenly) gains over the held-out teams on team-shared-full-table-2 and beats it at least 57% head to head.'
```

## Results

Gate: local-sheriff-table@oracle; checks: 100 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 83.6%             | +41.4% +/- 2.8   |
| 20      | 159,600         | 84.2%           | 0.30    | 85.3%             | +43.1% +/- 3.0   |
| 40      | 305,600         | 84.9%           | 0.30    | 86.2%             | +44.0% +/- 2.8   |
| 60      | 455,200         | 85.4%           | 0.31    | 86.6%             | +44.5% +/- 2.7   |

3725 s.

## Verdict

Verdict: iterate

Stronger rivals for an hour: 60.0% head to head against the champion and nothing over the held-out teams, -0.1% +/- 0.7 (note 0187).
