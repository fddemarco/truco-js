# 0209 team-signals-full-table-11

2026-12-30

## Hypothesis

With the nets that share their cards as a tenth of its rivals instead of a third (note 0207), the net with signals wins at least 5% more against team-shared-full-table-6 than team-signals-full-table-9 does, and loses nothing over the held-out teams.

## Command

```
pnpm lab team deep --players 6 --init team-signals-full-table-9 --matches 500000 --checks 4 --check-units 60 --price-every 15 --falta-gap 0.1 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-thrifty-table@partner;local-caller-table@live;local-bluffer-table@live;local-envido-lover-table@partner;local-tidy-table@live;local-maniac-table@live;local-falta-lover-table@liar;local-shover-table@partner;local-quiet-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-thrifty-table@partner;reads-falta/90/local-caller-table@live;reads-falta/90/local-bluffer-table@live;reads-falta/90/local-envido-lover-table@partner;reads-falta/90/local-tidy-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-falta-lover-table@liar;reads-falta/90/local-shover-table@partner;reads-falta/90/local-quiet-table@live;team-signals-full-table-6;team-signals-full-table-8;team-signals-full-table-9;planner:samples=4,share=0;planner:samples=6,share=0;team-shared-full-table-6;team-shared-full-table-4;team-shared-full-table-2' --seed 161 --state /mnt/project-files/bots-training/plan/team-signals-full-table-11.state.json --slug team-signals-full-table-11 --hypothesis 'With the nets that share their cards as a tenth of its rivals instead of a third (note 0207), the net with signals wins at least 5% more against team-shared-full-table-6 than team-signals-full-table-9 does, and loses nothing over the held-out teams.'
```

## Results

Gate: local-sheriff-table@live; checks: 60 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 79.7%             | +29.6% +/- 2.7   |
| 14      | 125,200         | 78.7%           | 0.26    | 80.1%             | +30.0% +/- 2.7   |
| 28      | 250,000         | 79.1%           | 0.26    | 79.5%             | +29.4% +/- 2.7   |
| 43      | 375,200         | 79.0%           | 0.26    | 81.5%             | +31.4% +/- 2.6   |
| 57      | 500,000         | 79.5%           | 0.26    | 80.5%             | +30.4% +/- 2.7   |

3537 s.

## Verdict

Verdict: drop

34.4% +/- 1.1 against team-shared-full-table-6 where team-signals-full-table-9 wins 29.7%, but -0.7% +/- 0.6 over the held-out teams (its note of fresh deals).
