# 0194 team-signals-full-table-8

2026-12-30

## Hypothesis

A long run with a falta that costs more the farther its tally was gains at least 1% over the held-out teams on the champion (team-signals-full-table-6), beats it at least 55% head to head, and sings fewer faltas with less than 28.

## Command

```
pnpm lab team deep --players 6 --init team-signals-full-table-6 --matches 1500000 --checks 4 --check-units 100 --price-every 12 --falta-gap 0.1 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-thrifty-table@partner;local-caller-table@live;local-bluffer-table@live;local-envido-lover-table@partner;local-tidy-table@live;local-maniac-table@live;local-falta-lover-table@liar;local-shover-table@partner;local-quiet-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-thrifty-table@partner;reads-falta/90/local-caller-table@live;reads-falta/90/local-bluffer-table@live;reads-falta/90/local-envido-lover-table@partner;reads-falta/90/local-tidy-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-falta-lover-table@liar;reads-falta/90/local-shover-table@partner;reads-falta/90/local-quiet-table@live;team-signals-full-table-3;team-signals-full-table-5;team-signals-full-table-6;team-signals-full-table-7;falta-gap-mild' --seed 111 --state /mnt/project-files/bots-training/plan/team-signals-full-table-8.state.json --slug team-signals-full-table-8 --hypothesis 'A long run with a falta that costs more the farther its tally was gains at least 1% over the held-out teams on the champion (team-signals-full-table-6), beats it at least 55% head to head, and sings fewer faltas with less than 28.'
```

## Results

Gate: local-sheriff-table@live; checks: 100 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 85.6%             | +34.3% +/- 2.1   |
| 32      | 375,200         | 82.6%           | 0.25    | 83.5%             | +32.2% +/- 2.3   |
| 72      | 750,000         | 82.9%           | 0.24    | 84.4%             | +33.2% +/- 2.2   |
| 105     | 1,125,200       | 83.2%           | 0.25    | 84.5%             | +33.2% +/- 2.3   |
| 137     | 1,500,000       | 83.4%           | 0.26    | 83.9%             | +32.7% +/- 2.4   |

8402 s.

## Verdict

Verdict: iterate

Not a champion by the rule: 53.8% head to head and -0.4% +/- 0.5 over the held-out teams (its note of fresh deals). It sings 31 to 54% fewer faltas with less than 28, and loses about half as many of them by 4 or more, for the same wins.
