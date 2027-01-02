# 0161 team-signals-full-table-5

2026-12-29

## Hypothesis

With 128 units instead of 32 and all else as in note 0157, the net gains against the search bot without losing over the other held-out teams: what stopped it was room, not its rivals.

## Command

```
pnpm lab team deep --players 6 --init team-signals-full-table-3 --widen 128 --share 0 --matches 1200000 --checks 4 --replay-share 0.5 --self 0.2 --batch 200 --price-every 6 --check-units 200 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-sheriff-table@alone;local-thrifty-table@liar;local-thrifty-table@partner;local-caller-table@live;local-bluffer-table@live;local-envido-lover-table@partner;local-tidy-table@live;local-maniac-table@live;local-falta-lover-table@liar;local-shover-table@partner;local-quiet-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-sheriff-table@alone;reads-falta/90/local-thrifty-table@liar;reads-falta/90/local-thrifty-table@partner;reads-falta/90/local-caller-table@live;reads-falta/90/local-bluffer-table@live;reads-falta/90/local-envido-lover-table@partner;reads-falta/90/local-tidy-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-falta-lover-table@liar;reads-falta/90/local-shover-table@partner;reads-falta/90/local-quiet-table@live;local-sheriff-table@live+local-tidy-table@live;team-signals-full-table-3;team-signals-full-table-2;team-signals-full-table;team-shared-full-table-2;planner:samples=3,share=0;planner:samples=4,share=0;planner:samples=6,share=0;reads-falta/90/planner:samples=4,share=0' --seed 75 --state /mnt/project-files/bots-training/wide/full-table-5.state.json --slug team-signals-full-table-5 --hypothesis 'With 128 units instead of 32 and all else as in note 0157, the net gains against the search bot without losing over the other held-out teams: what stopped it was room, not its rivals.'
```

## Results

Gate: local-sheriff-table@live; checks: 200 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 85.1%             | +30.8% +/- 1.5   |
| 17      | 300,000         | 75.0%           | 0.24    | 84.9%             | +30.6% +/- 1.5   |
| 33      | 600,000         | 75.2%           | 0.24    | 85.0%             | +30.6% +/- 1.5   |
| 50      | 900,000         | 76.0%           | 0.24    | 85.2%             | +30.8% +/- 1.5   |
| 66      | 1,200,000       | 76.1%           | 0.24    | 85.4%             | +31.0% +/- 1.5   |

4125 s.

## Verdict

Verdict: iterate

Room alone isn't it: with 128 units and the same training it equals the champion over the held-out teams (note 0163), where 32 units lost 1.4% (note 0159). Next, other mixes of rivals.
