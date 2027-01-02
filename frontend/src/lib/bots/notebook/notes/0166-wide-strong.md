# 0166 wide-strong

2026-12-29

## Hypothesis

Mostly against strong rivals (itself, the earlier nets, the search bot), the wide net beats team-signals-full-table-3 head to head by more than with an even mix, and loses nothing over the held-out teams.

## Command

```
pnpm lab team deep --players 6 --init team-signals-full-table-5 --share 0 --matches 300000 --checks 1 --replay-share 0.5 --pfsp 2 --self 0.4 --mixed 0.1 --mute 0.15 --batch 400 --price-every 12 --check-units 100 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-sheriff-table@alone;local-thrifty-table@liar;local-thrifty-table@partner;local-caller-table@live;local-bluffer-table@live;local-envido-lover-table@partner;local-tidy-table@live;local-maniac-table@live;local-falta-lover-table@liar;local-shover-table@partner;local-quiet-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-sheriff-table@alone;reads-falta/90/local-thrifty-table@liar;reads-falta/90/local-thrifty-table@partner;reads-falta/90/local-caller-table@live;reads-falta/90/local-bluffer-table@live;reads-falta/90/local-envido-lover-table@partner;reads-falta/90/local-tidy-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-falta-lover-table@liar;reads-falta/90/local-shover-table@partner;reads-falta/90/local-quiet-table@live;team-signals-full-table-3;team-signals-full-table-4;team-signals-full-table-5;planner:samples=4,share=0;planner:samples=6,share=0' --seed 95 --state /mnt/project-files/bots-training/wide/strong.state.json --slug wide-strong --hypothesis 'Mostly against strong rivals (itself, the earlier nets, the search bot), the wide net beats team-signals-full-table-3 head to head by more than with an even mix, and loses nothing over the held-out teams.'
```

## Results

Gate: local-sheriff-table@live; checks: 100 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 86.1%             | +30.8% +/- 2.3   |
| 27      | 300,000         | 75.2%           | 0.26    | 84.2%             | +28.9% +/- 2.4   |

1661 s.

## Verdict

Verdict: drop

Worse: -2.7% +/- 0.7 held out for 56.2% head to head (note 0167).
