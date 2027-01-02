# 0138 team-signals-pairs-2

2026-12-29

## Hypothesis

Three million more matches against stronger rivals (earlier nets, itself as it was, a bot that searches), with every move of half its decisions replayed, beat the current champion by at least 5% of matches over the held-out teams, and head to head.

## Command

```
pnpm lab team deep --players 4 --init team-signals-pairs --share 0 --matches 3000000 --checks 8 --replay-share 0.5 --self 0.1 --batch 200 --price-every 6 --check-units 300 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-sheriff-table@alone;local-thrifty-table@liar;local-thrifty-table@partner;local-caller-table@live;local-bluffer-table@live;local-envido-lover-table@partner;local-tidy-table@live;local-maniac-table@live;local-falta-lover-table@liar;local-shover-table@partner;local-quiet-table@live;local-sheriff-table@live+local-tidy-table@live;team-signals-pairs;team-signals-pairs-m2;team-signals-pairs-m5;team-shared-pairs;team-deep-pairs;planner:samples=4,share=1;planner:samples=4,share=0' --seed 61 --state /mnt/project-files/bots-training/team-signals-pairs-2.state.json --slug team-signals-pairs-2 --hypothesis 'Three million more matches against stronger rivals (earlier nets, itself as it was, a bot that searches), with every move of half its decisions replayed, beat the current champion by at least 5% of matches over the held-out teams, and head to head.'
```

## Results

Gate: local-sheriff-table@live; checks: 300 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 78.8%             | +29.3% +/- 1.5   |
| 8       | 375,000         | 73.4%           | 0.19    | 81.7%             | +32.2% +/- 1.5   |
| 15      | 750,000         | 76.1%           | 0.18    | 82.9%             | +33.4% +/- 1.5   |
| 22      | 1,125,000       | 77.4%           | 0.18    | 83.9%             | +34.4% +/- 1.4   |
| 30      | 1,500,000       | 78.6%           | 0.18    | 84.5%             | +35.0% +/- 1.4   |
| 37      | 1,875,000       | 78.9%           | 0.18    | 84.8%             | +35.3% +/- 1.4   |
| 44      | 2,250,000       | 79.4%           | 0.19    | 84.4%             | +34.8% +/- 1.5   |
| 52      | 2,625,000       | 80.1%           | 0.19    | 85.7%             | +36.2% +/- 1.4   |
| 60      | 3,000,000       | 80.8%           | 0.20    | 85.7%             | +36.2% +/- 1.4   |

3668 s.

## Verdict

Verdict: keep

Against the champion on fresh deals: the next note.
