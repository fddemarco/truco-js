# 0173 team-signals-pairs-6

2026-12-29

## Hypothesis

A net of 32 units that starts as team-signals-pairs-4 and learns how much the wide team-signals-pairs-5 likes each move keeps at least half of what the wide one gained over the held-out teams.

## Command

```
pnpm lab team deep --players 4 --init team-signals-pairs-4 --teacher team-signals-pairs-5 --teach 150000 --teach-lr 0.001 --minutes 0 --checks 1 --check-units 100 --pfsp 0 --mute 0.15 --slug team-signals-pairs-6 --hypothesis 'A net of 32 units that starts as team-signals-pairs-4 and learns how much the wide team-signals-pairs-5 likes each move keeps at least half of what the wide one gained over the held-out teams.'
```

## Results

Started by imitating team-signals-pairs-5 over 150,000 matches (cross-entropy 0.283).

Gate: local-sheriff-table@live; checks: 100 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 91.6%             | +31.9% +/- 1.9   |
| 0       | 0               | 0.0%            | 0.00    | 92.3%             | +32.6% +/- 2.0   |

183 s.

## Verdict

Verdict: keep

Holds: 32 units keep +1.9% of the +2.2% over the held-out teams.
