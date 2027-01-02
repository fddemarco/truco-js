# 0242 team-signals-full-table-14

2026-12-30

## Hypothesis

A third cycle, with each exploiter once among 33 rivals instead of three times: a fresh exploiter wins no more against it than against team-signals-full-table-13 (60.3%), and it is level again over the held-out teams with team-signals-full-table-9 (team-signals-full-table-13: -1.0%).

## Command

```
pnpm lab team deep --players 6 --init team-signals-full-table-13 --matches 600000 --checks 4 --check-units 60 --price-every 15 --falta-gap 0.1 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-thrifty-table@partner;local-caller-table@live;local-bluffer-table@live;local-envido-lover-table@partner;local-tidy-table@live;local-maniac-table@live;local-falta-lover-table@liar;local-shover-table@partner;local-quiet-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-thrifty-table@partner;reads-falta/90/local-caller-table@live;reads-falta/90/local-bluffer-table@live;reads-falta/90/local-envido-lover-table@partner;reads-falta/90/local-tidy-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-falta-lover-table@liar;reads-falta/90/local-shover-table@partner;reads-falta/90/local-quiet-table@live;team-signals-full-table-6;team-signals-full-table-8;team-signals-full-table-9;planner:samples=4,share=0;planner:samples=6,share=0;br-greedy;br-12;br-13;team-signals-full-table-10;team-signals-full-table-12;team-signals-full-table-13' --seed 201 --state /mnt/project-files/bots-training/plan/team-signals-full-table-14.state.json --slug team-signals-full-table-14 --hypothesis 'A third cycle, with each exploiter once among 33 rivals instead of three times: a fresh exploiter wins no more against it than against team-signals-full-table-13 (60.3%), and it is level again over the held-out teams with team-signals-full-table-9 (team-signals-full-table-13: -1.0%).'
```

## Results

Gate: local-sheriff-table@live; checks: 60 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 80.6%             | +30.9% +/- 2.7   |
| 11      | 150,000         | 79.1%           | 0.28    | 79.7%             | +30.0% +/- 2.8   |
| 21      | 300,000         | 78.9%           | 0.28    | 80.5%             | +30.8% +/- 2.9   |
| 31      | 450,000         | 79.1%           | 0.28    | 79.9%             | +30.2% +/- 3.0   |
| 41      | 600,000         | 79.3%           | 0.29    | 80.1%             | +30.4% +/- 2.7   |

2529 s.

## Verdict

Verdict: keep

Level again over the held-out teams, +0.1% +/- 0.6 (note 0245), and as hard to exploit as team-signals-full-table-13: 60.1% (note 0244). 52.0% +/- 1.1 head to head against the champion. Promoted.
