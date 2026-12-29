# 0173 team-senas-parejas-6

2026-12-29

## Hypothesis

A net of 32 units that starts as team-senas-parejas-4 and learns how much the wide team-senas-parejas-5 likes each move keeps at least half of what the wide one gained over the held-out teams.

## Command

```
pnpm lab team deep --players 4 --init team-senas-parejas-4 --teacher team-senas-parejas-5 --teach 150000 --teach-lr 0.001 --minutes 0 --checks 1 --check-units 100 --pfsp 0 --mute 0.15 --slug team-senas-parejas-6 --hypothesis 'A net of 32 units that starts as team-senas-parejas-4 and learns how much the wide team-senas-parejas-5 likes each move keeps at least half of what the wide one gained over the held-out teams.'
```

## Results

Started by imitating team-senas-parejas-5 over 150,000 partidos (cross-entropy 0.283).

Gate: local-sheriff-table@live; checks: 100 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 91.6%             | +31.9% +/- 1.9   |
| 0       | 0                | 0.0%            | 0.00    | 92.3%             | +32.6% +/- 2.0   |

183 s.

## Verdict

Verdict: keep

Holds: 32 units keep +1.9% of the +2.2% over the held-out teams.
