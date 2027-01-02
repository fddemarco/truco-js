# 0218 team-signals-full-table-13

2026-12-30

## Hypothesis

A second cycle: with the fresh exploiter of team-signals-full-table-12 (br-12, 64.9% against it) among its rivals too, a new one trained by the same recipe wins less than 61% against it, and it loses no more than 0.5% over the held-out teams on team-signals-full-table-9.

## Command

```
pnpm lab team deep --players 6 --init team-signals-full-table-12 --matches 600000 --checks 4 --check-units 60 --price-every 15 --falta-gap 0.1 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-thrifty-table@partner;local-caller-table@live;local-bluffer-table@live;local-envido-lover-table@partner;local-tidy-table@live;local-maniac-table@live;local-falta-lover-table@liar;local-shover-table@partner;local-quiet-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-thrifty-table@partner;reads-falta/90/local-caller-table@live;reads-falta/90/local-bluffer-table@live;reads-falta/90/local-envido-lover-table@partner;reads-falta/90/local-tidy-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-falta-lover-table@liar;reads-falta/90/local-shover-table@partner;reads-falta/90/local-quiet-table@live;team-signals-full-table-6;team-signals-full-table-8;team-signals-full-table-9;planner:samples=4,share=0;planner:samples=6,share=0;br-greedy;br-greedy;br-12;br-12;br-12;team-signals-full-table-10;team-signals-full-table-12' --seed 191 --state /mnt/project-files/bots-training/plan/team-signals-full-table-13.state.json --slug team-signals-full-table-13 --hypothesis 'A second cycle: with the fresh exploiter of team-signals-full-table-12 (br-12, 64.9% against it) among its rivals too, a new one trained by the same recipe wins less than 61% against it, and it loses no more than 0.5% over the held-out teams on team-signals-full-table-9.'
```

## Results

Gate: local-sheriff-table@live; checks: 60 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 78.9%             | +27.4% +/- 2.8   |
| 8       | 150,000         | 78.7%           | 0.27    | 80.0%             | +28.4% +/- 2.8   |
| 17      | 300,000         | 79.1%           | 0.27    | 78.9%             | +27.3% +/- 2.9   |
| 28      | 450,000         | 79.6%           | 0.28    | 80.4%             | +28.8% +/- 2.9   |
| 38      | 600,000         | 79.8%           | 0.28    | 81.6%             | +30.1% +/- 2.8   |

2367 s.

## Verdict

Verdict: iterate

Harder to exploit, 60.3% (note 0240), and 57.4% +/- 1.2 against br-12, where team-signals-full-table-12 won 36.7%. But -1.0% +/- 0.6 over the held-out teams (note 0219).
