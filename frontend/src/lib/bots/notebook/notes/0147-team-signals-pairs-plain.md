# 0147 team-signals-pairs-plain

2026-12-29

## Hypothesis

The control: as much training again against the rule bots as they were changes nothing in how it sings the falta.

## Command

```
pnpm lab team deep --players 4 --init team-signals-pairs-2 --share 0 --matches 400000 --checks 2 --replay-share 0.5 --self 0.2 --batch 200 --price-every 6 --check-units 200 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-sheriff-table@alone;local-thrifty-table@liar;local-thrifty-table@partner;local-caller-table@live;local-bluffer-table@live;local-envido-lover-table@partner;local-tidy-table@live;local-maniac-table@live;local-falta-lover-table@liar;local-shover-table@partner;local-quiet-table@live;local-sheriff-table@live+local-tidy-table@live;team-signals-pairs-2;team-signals-pairs;team-shared-pairs-2;planner:samples=4,share=0' --seed 73 --state /mnt/project-files/bots-training/falta/arm-plain.state.json --slug team-signals-pairs-plain --hypothesis 'The control: as much training again against the rule bots as they were changes nothing in how it sings the falta.'
```

## Results

Gate: local-sheriff-table@live; checks: 200 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 84.9%             | +31.6% +/- 1.6   |
| 3       | 200,000         | 77.7%           | 0.20    | 85.0%             | +31.7% +/- 1.7   |
| 7       | 400,000         | 78.6%           | 0.21    | 85.9%             | +32.5% +/- 1.7   |

420 s.

## Verdict

Verdict: drop

Not quite a control that stands still: 0.94 faltas out of nothing (from 1.24), -2.3% +/- 0.8 over the held-out teams, -1.4% against readers it never met.
