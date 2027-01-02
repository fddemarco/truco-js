# 0168 team-signals-full-table-6

2026-12-29

## Hypothesis

With 128 units and its rivals drawn evenly, the net gains over the held-out teams on the current champion, and beats it at least 57% head to head.

## Command

```
pnpm lab team deep --players 6 --init wide-even --share 0 --matches 1600000 --checks 4 --replay-share 0.5 --pfsp 0 --self 0.2 --mixed 0.1 --mute 0.15 --batch 400 --price-every 12 --check-units 100 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-sheriff-table@alone;local-thrifty-table@liar;local-thrifty-table@partner;local-caller-table@live;local-bluffer-table@live;local-envido-lover-table@partner;local-tidy-table@live;local-maniac-table@live;local-falta-lover-table@liar;local-shover-table@partner;local-quiet-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-sheriff-table@alone;reads-falta/90/local-thrifty-table@liar;reads-falta/90/local-thrifty-table@partner;reads-falta/90/local-caller-table@live;reads-falta/90/local-bluffer-table@live;reads-falta/90/local-envido-lover-table@partner;reads-falta/90/local-tidy-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-falta-lover-table@liar;reads-falta/90/local-shover-table@partner;reads-falta/90/local-quiet-table@live;team-signals-full-table-3;team-signals-full-table-4;team-signals-full-table-5;wide-even;planner:samples=4,share=0;planner:samples=6,share=0' --seed 97 --state /mnt/project-files/bots-training/wide/team-signals-full-table-6.state.json --slug team-signals-full-table-6 --hypothesis 'With 128 units and its rivals drawn evenly, the net gains over the held-out teams on the current champion, and beats it at least 57% head to head.'
```

## Results

Gate: local-sheriff-table@live; checks: 100 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 85.8%             | +31.9% +/- 2.2   |
| 37      | 400,000         | 84.5%           | 0.24    | 86.1%             | +32.3% +/- 2.2   |
| 74      | 800,000         | 84.8%           | 0.24    | 86.4%             | +32.5% +/- 2.2   |
| 110     | 1,200,000       | 85.1%           | 0.24    | 86.8%             | +33.0% +/- 2.2   |
| 133     | 1,600,000       | 85.4%           | 0.25    | 87.7%             | +33.8% +/- 2.1   |

8198 s.

## Verdict

Verdict: keep

Refuted on one number, promoted all the same: +1.9% +/- 0.5 over the held-out teams and 56.5% head to head, not 57%.
