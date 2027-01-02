# 0192 answers

2026-12-30

## Hypothesis

Remembering how the rivals answer its trucos and envidos, also when that ends the hand, the small net wins at least 0.5% more over rule bots it never met than its twin falta-gap-mild, and no less head to head.

## Command

```
pnpm lab team deep --players 6 --init team-signals-full-table-7 --layer live --matches 200000 --checks 1 --check-units 50 --mute 0.1 --price 3000 --price-every 30 --pool 'local-sheriff-table@liar;local-sheriff-table@live;local-thrifty-table@partner;local-caller-table@live;local-bluffer-table@live;local-envido-lover-table@partner;local-tidy-table@live;local-maniac-table@live;local-falta-lover-table@liar;local-shover-table@partner;local-quiet-table@live;reads-falta/90/local-sheriff-table@liar;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-thrifty-table@partner;reads-falta/90/local-caller-table@live;reads-falta/90/local-bluffer-table@live;reads-falta/90/local-envido-lover-table@partner;reads-falta/90/local-tidy-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-falta-lover-table@liar;reads-falta/90/local-shover-table@partner;reads-falta/90/local-quiet-table@live;team-signals-full-table-3;team-signals-full-table-6;team-signals-full-table-7' --seed 101 --falta-gap 0.1 --answers 1 --state /mnt/project-files/bots-training/plan/answers.state.json --slug answers --hypothesis 'Remembering how the rivals answer its trucos and envidos, also when that ends the hand, the small net wins at least 0.5% more over rule bots it never met than its twin falta-gap-mild, and no less head to head.'
```

## Results

Gate: local-sheriff-table@live; checks: 50 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 87.5%             | +32.6% +/- 3.1   |
| 6       | 200,000         | 84.9%           | 0.30    | 86.9%             | +32.0% +/- 3.3   |

343 s.

## Verdict

Verdict: drop

Over nine teams it never met -0.1% +/- 0.3, and 49.6% +/- 1.0 head to head, against note 0191's net. The code was taken out.
