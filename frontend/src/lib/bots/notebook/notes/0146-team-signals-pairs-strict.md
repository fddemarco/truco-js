# 0146 team-signals-pairs-strict

2026-12-29

## Hypothesis

With only rule bots that want a falta from 90%, the net learns that everybody folds: it sings more of them with little tally than with four variations.

## Command

```
pnpm lab team deep --players 4 --init team-signals-pairs-2 --share 0 --matches 400000 --checks 2 --replay-share 0.5 --self 0.2 --batch 200 --price-every 6 --check-units 200 --pool 'reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-sheriff-table@alone;reads-falta/90/local-thrifty-table@liar;reads-falta/90/local-thrifty-table@partner;reads-falta/90/local-caller-table@live;reads-falta/90/local-bluffer-table@live;reads-falta/90/local-envido-lover-table@partner;reads-falta/90/local-tidy-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-falta-lover-table@liar;reads-falta/90/local-shover-table@partner;reads-falta/90/local-quiet-table@live;local-sheriff-table@live+local-tidy-table@live;team-signals-pairs-2;team-signals-pairs;team-shared-pairs-2;planner:samples=4,share=0' --seed 73 --state /mnt/project-files/bots-training/falta/arm-strict.state.json --slug team-signals-pairs-strict --hypothesis 'With only rule bots that want a falta from 90%, the net learns that everybody folds: it sings more of them with little tally than with four variations.'
```

## Results

Gate: local-sheriff-table@live; checks: 200 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 83.2%             | +30.5% +/- 1.6   |
| 4       | 200,000         | 77.4%           | 0.19    | 85.6%             | +32.9% +/- 1.6   |
| 7       | 400,000         | 78.5%           | 0.18    | 84.2%             | +31.5% +/- 1.6   |

439 s.

## Verdict

Verdict: drop

Refuted the other way: it sings the fewest faltas (0.36 against partner), but plays worse against everybody else, -5.3% +/- 0.9 over the held-out teams.
