# 0144 team-signals-pairs-varied

2026-12-29

## Hypothesis

Rule bots that are another of four each match (their own answer to a falta, or a bar of 50, 75 or 90% of winning it) make the net sing it out of nothing at most half as often, and it loses nothing over the held-out teams.

## Command

```
pnpm lab team deep --players 4 --init team-signals-pairs-2 --share 0 --matches 400000 --checks 2 --replay-share 0.5 --self 0.2 --batch 200 --price-every 6 --check-units 200 --pool 'varied/local-sheriff-table@liar;varied/local-sheriff-table@live;varied/local-sheriff-table@alone;varied/local-thrifty-table@liar;varied/local-thrifty-table@partner;varied/local-caller-table@live;varied/local-bluffer-table@live;varied/local-envido-lover-table@partner;varied/local-tidy-table@live;varied/local-maniac-table@live;varied/local-falta-lover-table@liar;varied/local-shover-table@partner;varied/local-quiet-table@live;local-sheriff-table@live+local-tidy-table@live;team-signals-pairs-2;team-signals-pairs;team-shared-pairs-2;planner:samples=4,share=0' --seed 73 --state /mnt/project-files/bots-training/falta/arm-varied.state.json --slug team-signals-pairs-varied --hypothesis 'Rule bots that are another of four each match (their own answer to a falta, or a bar of 50, 75 or 90% of winning it) make the net sing it out of nothing at most half as often, and it loses nothing over the held-out teams.'
```

## Results

Gate: local-sheriff-table@live; checks: 200 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 84.3%             | +31.5% +/- 1.5   |
| 3       | 200,000         | 77.1%           | 0.20    | 84.4%             | +31.7% +/- 1.7   |
| 7       | 400,000         | 78.5%           | 0.19    | 85.8%             | +33.0% +/- 1.6   |

435 s.

## Verdict

Verdict: drop

Faltas out of nothing halved (1.24 to 0.61 against partner), but -3.3% +/- 0.8 over the held-out teams and nothing gained against readers it never met.
