# 0177 team-signals-full-table-7

2026-12-29

## Hypothesis

A net of 32 units that starts as team-signals-full-table-3 and learns how much the wide team-signals-full-table-6 likes each move keeps at least half of what the wide one gained over the held-out teams.

## Command

```
pnpm lab team deep --players 6 --init team-signals-full-table-3 --teacher team-signals-full-table-6 --teach 200000 --teach-lr 0.001 --minutes 0 --checks 1 --check-units 100 --pfsp 0 --mute 0.15 --slug team-signals-full-table-7 --hypothesis 'A net of 32 units that starts as team-signals-full-table-3 and learns how much the wide team-signals-full-table-6 likes each move keeps at least half of what the wide one gained over the held-out teams.'
```

## Results

Started by imitating team-signals-full-table-6 over 200,000 matches (cross-entropy 0.306).

Gate: local-sheriff-table@live; checks: 100 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 90.0%             | +30.7% +/- 2.2   |
| 0       | 0               | 0.0%            | 0.00    | 91.6%             | +32.3% +/- 2.2   |

152 s.

## Verdict

Verdict: keep

Holds: 32 units keep +1.8% of the +1.9% over the held-out teams.
