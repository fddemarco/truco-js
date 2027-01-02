# 0213 br-greedy

2026-12-30

## Hypothesis

A best response trained only against the 3 v 3 champion with signals, starting from it, wins at least 60% against it: how exploitable it is while it plays its likeliest move.

## Command

```
pnpm lab team deep --players 6 --init team-signals-full-table-9 --matches 200000 --checks 4 --check-units 150 --price-every 6 --self 0 --mixed 0 --mute 0 --pool team-signals-full-table-9 --seed 301 --slug br-greedy --hypothesis 'A best response trained only against the 3 v 3 champion with signals, starting from it, wins at least 60% against it: how exploitable it is while it plays its likeliest move.'
```

## Results

Gate: local-sheriff-table@live; checks: 150 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 49.3%             | +37.3% +/- 5.7   |
| 7       | 50,000          | 59.7%           | 0.27    | 68.3%             | +56.3% +/- 6.0   |
| 13      | 100,000         | 70.2%           | 0.24    | 73.3%             | +61.3% +/- 6.2   |
| 19      | 150,000         | 72.8%           | 0.24    | 73.7%             | +61.7% +/- 5.5   |
| 24      | 200,000         | 73.5%           | 0.24    | 75.0%             | +63.0% +/- 5.5   |

1471 s.

## Verdict

Verdict: keep

Confirmed, by far: 72.6% +/- 1.5 against the champion on fresh deals (1,500 pairs, seed 95000), and 71.7% +/- 1.6 when the champion draws its moves. It wins 66.1% +/- 1.9 and 71.2% +/- 1.9 against team-signals-full-table-6 and -8, and only 39 to 41% against three held-out rule teams (400 pairs each). It scores 18.3 points a match in the envido to the champion's 11.1, and the rest is even: this one raises 5.4 envidos a match, mostly to falta, and the champion folds. That is the hole, more than how often it opens (10.1): with its openings masked the champion wins 32.6%, and answering the falta by its chance (`reads-falta/50`) 65.7% +/- 1.6, against 26.9% as it is. Rule teams raise 0 to 1.7 a match against it and hardly ever to falta, which is likely why it never learned better. An exploiter, not a bot to play with.
