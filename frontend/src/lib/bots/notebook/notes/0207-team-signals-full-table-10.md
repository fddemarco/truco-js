# 0207 team-signals-full-table-10

2026-12-30

## Hypothesis

With the nets that share their cards as a third of its rivals (Franco's idea), the net with signals wins at least 3% more against team-shared-full-table-6 than team-signals-full-table-9 does, beats team-signals-full-table-9 at least 53% head to head, and loses no more than 1% over the held-out teams.

## Command

```
pnpm lab team deep --players 6 --init team-signals-full-table-9 --matches 800000 --checks 4 --check-units 60 --price-every 15 --falta-gap 0.1 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-thrifty-table@partner;local-caller-table@live;local-bluffer-table@live;local-envido-lover-table@partner;local-tidy-table@live;local-maniac-table@live;local-falta-lover-table@liar;local-shover-table@partner;local-quiet-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-thrifty-table@partner;reads-falta/90/local-caller-table@live;reads-falta/90/local-bluffer-table@live;reads-falta/90/local-envido-lover-table@partner;reads-falta/90/local-tidy-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-falta-lover-table@liar;reads-falta/90/local-shover-table@partner;reads-falta/90/local-quiet-table@live;team-signals-full-table-6;team-signals-full-table-8;team-signals-full-table-9;planner:samples=4,share=0;planner:samples=6,share=0;team-shared-full-table-6;team-shared-full-table-6;team-shared-full-table-6;team-shared-full-table-6;team-shared-full-table-6;team-shared-full-table-6;team-shared-full-table-6;team-shared-full-table-5;team-shared-full-table-5;team-shared-full-table-4;team-shared-full-table-4;team-shared-full-table-3;team-shared-full-table-2' --seed 151 --state /mnt/project-files/bots-training/plan/team-signals-full-table-10.state.json --slug team-signals-full-table-10 --hypothesis 'With the nets that share their cards as a third of its rivals (Franco'\''s idea), the net with signals wins at least 3% more against team-shared-full-table-6 than team-signals-full-table-9 does, beats team-signals-full-table-9 at least 53% head to head, and loses no more than 1% over the held-out teams.'
```

## Results

Gate: local-sheriff-table@live; checks: 60 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 67.0%             | +28.4% +/- 2.6   |
| 15      | 200,000         | 67.6%           | 0.26    | 68.3%             | +29.8% +/- 3.1   |
| 31      | 400,000         | 70.0%           | 0.25    | 70.8%             | +32.3% +/- 3.1   |
| 44      | 600,000         | 71.5%           | 0.25    | 72.0%             | +33.5% +/- 3.2   |
| 57      | 800,000         | 71.3%           | 0.26    | 72.0%             | +33.5% +/- 2.9   |

3509 s.

## Verdict

Verdict: iterate

A specialist: 28.6% to 49.4% +/- 1.2 against team-shared-full-table-6 and 52.4% +/- 1.1 against its old self, but -3.5% +/- 0.6 over the pool and +0.0% +/- 3.7 against team-shared-full-table, which it never met. It sings 3.0 faltas a match against the first, 2.3 before.
