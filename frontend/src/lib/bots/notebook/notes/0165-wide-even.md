# 0165 wide-even

2026-12-29

## Hypothesis

Drawing the rivals evenly instead of by how hard they are, the wide net gains at least 2% over the held-out teams on team-signals-full-table-3 and still beats it head to head.

## Command

```
pnpm lab team deep --players 6 --init team-signals-full-table-5 --share 0 --matches 300000 --checks 1 --replay-share 0.5 --pfsp 0 --self 0.2 --mixed 0.1 --mute 0.15 --batch 400 --price-every 12 --check-units 100 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-sheriff-table@alone;local-thrifty-table@liar;local-thrifty-table@partner;local-caller-table@live;local-bluffer-table@live;local-envido-lover-table@partner;local-tidy-table@live;local-maniac-table@live;local-falta-lover-table@liar;local-shover-table@partner;local-quiet-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-sheriff-table@alone;reads-falta/90/local-thrifty-table@liar;reads-falta/90/local-thrifty-table@partner;reads-falta/90/local-caller-table@live;reads-falta/90/local-bluffer-table@live;reads-falta/90/local-envido-lover-table@partner;reads-falta/90/local-tidy-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-falta-lover-table@liar;reads-falta/90/local-shover-table@partner;reads-falta/90/local-quiet-table@live;team-signals-full-table-3;team-signals-full-table-4;team-signals-full-table-5;planner:samples=4,share=0;planner:samples=6,share=0' --seed 95 --state /mnt/project-files/bots-training/wide/even.state.json --slug wide-even --hypothesis 'Drawing the rivals evenly instead of by how hard they are, the wide net gains at least 2% over the held-out teams on team-signals-full-table-3 and still beats it head to head.'
```

## Results

Gate: local-sheriff-table@live; checks: 100 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 86.1%             | +30.8% +/- 2.3   |
| 28      | 300,000         | 85.5%           | 0.24    | 87.0%             | +31.7% +/- 2.3   |

1719 s.

## Verdict

Verdict: keep

The better mix: +0.4% +/- 0.5 over the pool, +0.2% +/- 0.6 held out and 55.3% head to head after 300,000 matches (note 0167). Go on with it for longer.
