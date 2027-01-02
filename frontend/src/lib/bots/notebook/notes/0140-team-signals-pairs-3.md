# 0140 team-signals-pairs-3

2026-12-29

## Hypothesis

Against rivals that answer a falta envido by what is at stake, the champion with signals stops singing it out of nothing: at most half as often a match against partner and against readers it never met, and it loses nothing over the held-out teams.

## Command

```
pnpm lab team deep --players 4 --init team-signals-pairs-2 --share 0 --matches 750000 --checks 5 --replay-share 0.5 --self 0.2 --batch 200 --price-every 6 --check-units 300 --pool 'reads-falta/32/26/25/local-sheriff-table@live;reads-falta/32/26/25/local-caller-table@live;reads-falta/32/0/25/local-envido-lover-table@partner;reads-falta/32/26/25/local-maniac-table@live;reads-falta/32/26/25/local-bluffer-table@live;reads-falta/32/28/25/local-tidy-table@live;reads-falta/32/0/25/local-shover-table@partner;reads-falta/32/26/25/local-thrifty-table@liar;reads-falta/32/26/25/local-quiet-table@live;local-sheriff-table@liar;local-caller-table@live;local-bluffer-table@live;local-maniac-table@live;local-falta-lover-table@liar;local-shover-table@partner;team-signals-pairs-2;team-signals-pairs;team-shared-pairs-2;planner:samples=4,share=0' --seed 71 --state /mnt/project-files/bots-training/falta/pairs.state.json --slug team-signals-pairs-3 --hypothesis 'Against rivals that answer a falta envido by what is at stake, the champion with signals stops singing it out of nothing: at most half as often a match against partner and against readers it never met, and it loses nothing over the held-out teams.'
```

## Results

Gate: local-sheriff-table@live; checks: 300 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 82.6%             | +29.0% +/- 1.4   |
| 3       | 150,000         | 76.7%           | 0.20    | 83.6%             | +30.0% +/- 1.5   |
| 5       | 300,000         | 77.9%           | 0.19    | 83.9%             | +30.3% +/- 1.4   |
| 8       | 450,000         | 78.6%           | 0.19    | 84.2%             | +30.6% +/- 1.5   |
| 10      | 600,000         | 79.0%           | 0.19    | 84.9%             | +31.3% +/- 1.4   |
| 13      | 750,000         | 79.2%           | 0.19    | 84.8%             | +31.2% +/- 1.4   |

810 s.

## Verdict

Verdict: drop

Half as many faltas out of nothing (1.29 to 0.67 a match against partner), but 2.6% worse over the held-out teams (note 0142): half of the rule bots it had trained with were missing from its pool. The bar was named reads-falta/open/raise/short/base then.
