# 0186 signals-best

2026-12-29

## Hypothesis

Showing every card from the three up instead of only the best one, a net of 32 units trained for 200,000 matches beats its twin that shows only the best at least 52% head to head.

## Command

```
pnpm lab team deep --players 6 --init team-signals-full-table-7 --layer live --matches 200000 --checks 1 --check-units 50 --mute 0.1 --price 3000 --price-every 30 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-thrifty-table@partner;local-caller-table@live;local-bluffer-table@live;local-envido-lover-table@partner;local-tidy-table@live;local-maniac-table@live;local-falta-lover-table@liar;local-shover-table@partner;local-quiet-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-thrifty-table@partner;reads-falta/90/local-caller-table@live;reads-falta/90/local-bluffer-table@live;reads-falta/90/local-envido-lover-table@partner;reads-falta/90/local-tidy-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-falta-lover-table@liar;reads-falta/90/local-shover-table@partner;reads-falta/90/local-quiet-table@live;team-signals-full-table-3;team-signals-full-table-6;team-signals-full-table-7' --seed 101 --state /mnt/project-files/bots-training/plan/signals-best.state.json --slug signals-best --hypothesis 'Showing every card from the three up instead of only the best one, a net of 32 units trained for 200,000 matches beats its twin that shows only the best at least 52% head to head.'
```

## Results

Gate: local-sheriff-table@live; checks: 50 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 87.5%             | +32.6% +/- 3.1   |
| 16      | 200,000         | 84.9%           | 0.30    | 86.7%             | +31.7% +/- 3.1   |

950 s.

## Verdict

Verdict: drop

The control twin of notes 0185, 0188, 0189 and 0191.
