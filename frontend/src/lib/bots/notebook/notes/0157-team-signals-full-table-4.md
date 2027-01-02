# 0157 team-signals-full-table-4

2026-12-29

## Hypothesis

With the search bot four times among its rivals, the net wins back at least half of the 8.5% it lost against it (note 0155), loses nothing over the other held-out teams, and sings no more faltas out of nothing than now.

## Command

```
pnpm lab team deep --players 6 --init team-signals-full-table-3 --share 0 --matches 1200000 --checks 4 --replay-share 0.5 --self 0.2 --batch 200 --price-every 6 --check-units 200 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-sheriff-table@alone;local-thrifty-table@liar;local-thrifty-table@partner;local-caller-table@live;local-bluffer-table@live;local-envido-lover-table@partner;local-tidy-table@live;local-maniac-table@live;local-falta-lover-table@liar;local-shover-table@partner;local-quiet-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-sheriff-table@alone;reads-falta/90/local-thrifty-table@liar;reads-falta/90/local-thrifty-table@partner;reads-falta/90/local-caller-table@live;reads-falta/90/local-bluffer-table@live;reads-falta/90/local-envido-lover-table@partner;reads-falta/90/local-tidy-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-falta-lover-table@liar;reads-falta/90/local-shover-table@partner;reads-falta/90/local-quiet-table@live;local-sheriff-table@live+local-tidy-table@live;team-signals-full-table-3;team-signals-full-table-2;team-signals-full-table;team-shared-full-table-2;planner:samples=3,share=0;planner:samples=4,share=0;planner:samples=6,share=0;reads-falta/90/planner:samples=4,share=0' --seed 75 --state /mnt/project-files/bots-training/falta/full-table-4.state.json --slug team-signals-full-table-4 --hypothesis 'With the search bot four times among its rivals, the net wins back at least half of the 8.5% it lost against it (note 0155), loses nothing over the other held-out teams, and sings no more faltas out of nothing than now.'
```

## Results

Gate: local-sheriff-table@live; checks: 200 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 85.1%             | +30.8% +/- 1.5   |
| 11      | 300,000         | 75.3%           | 0.24    | 84.7%             | +30.3% +/- 1.5   |
| 21      | 600,000         | 75.3%           | 0.25    | 85.1%             | +30.7% +/- 1.5   |
| 31      | 900,000         | 75.7%           | 0.25    | 84.3%             | +30.0% +/- 1.5   |
| 43      | 1,200,000       | 76.0%           | 0.26    | 84.7%             | +30.4% +/- 1.5   |

2696 s.

## Verdict

Verdict: drop

Not promoted: it wins back about half of what was lost against the search bot, and pays for it everywhere else (notes 0158-0160).
