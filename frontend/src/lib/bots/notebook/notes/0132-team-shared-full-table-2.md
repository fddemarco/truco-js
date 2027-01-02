# 0132 team-shared-full-table-2

2026-12-29

## Hypothesis

Three million more matches against stronger rivals (earlier nets, itself as it was, a bot that searches), with every move of half its decisions replayed, beat the current champion by at least 5% of matches over the held-out teams, and head to head.

## Command

```
pnpm lab team deep --players 6 --init team-shared-full-table --share 1 --matches 3000000 --checks 8 --replay-share 0.5 --self 0.1 --batch 200 --price-every 6 --check-units 300 --pool 'local-sheriff-table@oracle;local-thrifty-table@oracle;local-caller-table@oracle;local-bluffer-table@oracle;local-envido-lover-table@oracle;local-tidy-table@oracle;local-maniac-table@oracle;local-falta-lover-table@oracle;local-shover-table@oracle;local-quiet-table@oracle;local-sheriff-table@live;local-bluffer-table@live;local-shover-table@partner;team-shared-full-table;team-shared-full-table-m2;team-shared-full-table-m5;team-signals-full-table;team-deep-full-table;planner:samples=4,share=1;planner:samples=4,share=0' --seed 61 --state /mnt/project-files/bots-training/team-shared-full-table-2.state.json --slug team-shared-full-table-2 --hypothesis 'Three million more matches against stronger rivals (earlier nets, itself as it was, a bot that searches), with every move of half its decisions replayed, beat the current champion by at least 5% of matches over the held-out teams, and head to head.'
```

## Results

Gate: local-sheriff-table@oracle; checks: 300 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 82.5%             | +28.5% +/- 1.4   |
| 28      | 375,000         | 78.7%           | 0.22    | 85.6%             | +31.7% +/- 1.5   |
| 52      | 750,000         | 86.2%           | 0.22    | 89.8%             | +35.9% +/- 1.5   |
| 66      | 1,125,000       | 87.1%           | 0.23    | 91.0%             | +37.1% +/- 1.5   |
| 81      | 1,500,000       | 88.2%           | 0.24    | 90.9%             | +36.9% +/- 1.5   |
| 95      | 1,875,000       | 88.7%           | 0.25    | 91.0%             | +37.1% +/- 1.5   |
| 110     | 2,250,000       | 89.2%           | 0.26    | 91.1%             | +37.2% +/- 1.5   |
| 125     | 2,625,000       | 89.3%           | 0.26    | 91.9%             | +37.9% +/- 1.4   |
| 139     | 3,000,000       | 89.8%           | 0.27    | 92.0%             | +38.0% +/- 1.4   |

Stopped once and continued from its saved state; about 139 minutes of training in all.

## Verdict

Verdict: keep

Against the champion on fresh deals: note 0133. The checks rose until 1.1 million matches and little after.
