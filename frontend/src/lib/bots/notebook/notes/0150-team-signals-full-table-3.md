# 0150 team-signals-full-table-3

2026-12-29

## Hypothesis

With every rule bot twice, as it is and with a bar of 90% for the falta, the net sings it out of nothing at most half as often as the current champion, loses nothing over the held-out teams, and gains at least 2% against readers of the falta it never met.

## Command

```
pnpm lab team deep --players 6 --init team-signals-full-table-2 --share 0 --matches 1200000 --checks 4 --replay-share 0.5 --self 0.2 --batch 200 --price-every 6 --check-units 200 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-sheriff-table@alone;local-thrifty-table@liar;local-thrifty-table@partner;local-caller-table@live;local-bluffer-table@live;local-envido-lover-table@partner;local-tidy-table@live;local-maniac-table@live;local-falta-lover-table@liar;local-shover-table@partner;local-quiet-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-sheriff-table@alone;reads-falta/90/local-thrifty-table@liar;reads-falta/90/local-thrifty-table@partner;reads-falta/90/local-caller-table@live;reads-falta/90/local-bluffer-table@live;reads-falta/90/local-envido-lover-table@partner;reads-falta/90/local-tidy-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-falta-lover-table@liar;reads-falta/90/local-shover-table@partner;reads-falta/90/local-quiet-table@live;local-sheriff-table@live+local-tidy-table@live;team-signals-full-table-2;team-signals-full-table;team-shared-full-table-2;planner:samples=4,share=0' --seed 74 --state /mnt/project-files/bots-training/falta/full-table-3.state.json --slug team-signals-full-table-3 --hypothesis 'With every rule bot twice, as it is and with a bar of 90% for the falta, the net sings it out of nothing at most half as often as the current champion, loses nothing over the held-out teams, and gains at least 2% against readers of the falta it never met.'
```

## Results

Gate: local-sheriff-table@live; checks: 200 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 85.4%             | +29.2% +/- 1.5   |
| 9       | 300,000         | 75.0%           | 0.25    | 85.9%             | +29.6% +/- 1.5   |
| 17      | 600,000         | 75.9%           | 0.24    | 86.2%             | +30.0% +/- 1.5   |
| 26      | 900,000         | 76.6%           | 0.25    | 87.1%             | +30.9% +/- 1.4   |
| 34      | 1,200,000       | 77.3%           | 0.25    | 87.0%             | +30.7% +/- 1.5   |

2128 s.

## Verdict

Verdict: keep

What it is worth: notes 0154 to 0156. The hypothesis holds only for the readers; promoted for that and for head to head.
