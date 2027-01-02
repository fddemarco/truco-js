# 0205 team-signals-full-table-9

2026-12-30

## Hypothesis

With the search bot back among its rivals, as in note 0203, the net gains at least 1% over the held-out teams on team-signals-full-table-6, the champion, and beats it at least 55% head to head.

## Command

```
pnpm lab team deep --players 6 --init team-signals-full-table-8 --matches 500000 --checks 3 --check-units 60 --price-every 15 --falta-gap 0.1 --lr 0.0004 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-thrifty-table@partner;local-caller-table@live;local-bluffer-table@live;local-envido-lover-table@partner;local-tidy-table@live;local-maniac-table@live;local-falta-lover-table@liar;local-shover-table@partner;local-quiet-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-thrifty-table@partner;reads-falta/90/local-caller-table@live;reads-falta/90/local-bluffer-table@live;reads-falta/90/local-envido-lover-table@partner;reads-falta/90/local-tidy-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-falta-lover-table@liar;reads-falta/90/local-shover-table@partner;reads-falta/90/local-quiet-table@live;team-signals-full-table-3;team-signals-full-table-5;team-signals-full-table-6;team-signals-full-table-7;team-signals-full-table-8;planner:samples=4,share=0;planner:samples=6,share=0;planner:samples=8,share=0;reads-falta/90/planner:samples=4,share=0' --seed 141 --state /mnt/project-files/bots-training/plan/team-signals-full-table-9.state.json --slug team-signals-full-table-9 --hypothesis 'With the search bot back among its rivals, as in note 0203, the net gains at least 1% over the held-out teams on team-signals-full-table-6, the champion, and beats it at least 55% head to head.'
```

## Results

Gate: local-sheriff-table@live; checks: 60 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 83.3%             | +31.3% +/- 3.1   |
| 15      | 166,800         | 82.7%           | 0.26    | 82.7%             | +30.7% +/- 3.4   |
| 24      | 333,600         | 82.5%           | 0.26    | 83.1%             | +31.0% +/- 3.0   |
| 33      | 500,000         | 83.1%           | 0.26    | 83.2%             | +31.1% +/- 3.1   |

2043 s.

## Verdict

Verdict: iterate

Not a champion by the rule: 52.8% +/- 1.0 head to head and -0.1% +/- 0.6 over the held-out teams. Against sheriff it sings 37 to 44% fewer faltas with less than 28 than the champion. Promoted all the same, by Franco's choice: no weaker, and fewer coin flips.
