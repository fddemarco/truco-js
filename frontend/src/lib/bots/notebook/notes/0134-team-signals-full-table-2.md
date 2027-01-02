# 0134 team-signals-full-table-2

2026-12-29

## Hypothesis

Three million more matches against stronger rivals (earlier nets, itself as it was, a bot that searches), with every move of half its decisions replayed, beat the current champion by at least 5% of matches over the held-out teams, and head to head.

## Command

```
pnpm lab team deep --players 6 --init team-signals-full-table --share 0 --matches 3000000 --checks 8 --replay-share 0.5 --self 0.1 --batch 200 --price-every 6 --check-units 300 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-sheriff-table@alone;local-thrifty-table@liar;local-thrifty-table@partner;local-caller-table@live;local-bluffer-table@live;local-envido-lover-table@partner;local-tidy-table@live;local-maniac-table@live;local-falta-lover-table@liar;local-shover-table@partner;local-quiet-table@live;local-sheriff-table@live+local-tidy-table@live;team-signals-full-table;team-signals-full-table-m2;team-signals-full-table-m5;team-shared-full-table;team-deep-full-table;planner:samples=4,share=1;planner:samples=4,share=0' --seed 61 --state /mnt/project-files/bots-training/team-signals-full-table-2.state.json --slug team-signals-full-table-2 --hypothesis 'Three million more matches against stronger rivals (earlier nets, itself as it was, a bot that searches), with every move of half its decisions replayed, beat the current champion by at least 5% of matches over the held-out teams, and head to head.'
```

## Results

Gate: local-sheriff-table@live; checks: 300 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 77.7%             | +28.5% +/- 1.4   |
| 12      | 375,000         | 73.8%           | 0.26    | 82.5%             | +33.3% +/- 1.4   |
| 24      | 750,000         | 78.0%           | 0.27    | 83.4%             | +34.3% +/- 1.4   |
| 36      | 1,125,000       | 78.9%           | 0.27    | 84.2%             | +35.0% +/- 1.4   |
| 49      | 1,500,000       | 79.7%           | 0.26    | 84.0%             | +34.9% +/- 1.4   |
| 62      | 1,875,000       | 80.0%           | 0.26    | 85.3%             | +36.2% +/- 1.4   |
| 74      | 2,250,000       | 80.3%           | 0.26    | 85.3%             | +36.1% +/- 1.4   |
| 87      | 2,625,000       | 80.6%           | 0.27    | 85.2%             | +36.0% +/- 1.4   |
| 100     | 3,000,000       | 80.7%           | 0.27    | 85.5%             | +36.4% +/- 1.4   |

6119 s.

## Verdict

Verdict: keep

Against the champion on fresh deals: the next note.
