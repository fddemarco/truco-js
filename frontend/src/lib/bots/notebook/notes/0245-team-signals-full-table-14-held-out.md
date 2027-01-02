# 0245 team-signals-full-table-14-held-out

2026-12-30

## Hypothesis

On the same fresh deals, of the three nets trained with exploiters, team-signals-full-table-14 loses the least over the held-out teams on the champion, team-signals-full-table-9, and no more than 0.5%.

## Command

```
pnpm lab team compare 'team-signals-full-table-14;team-signals-full-table-13;team-signals-full-table-12' --vs team-signals-full-table-9 --players 6 --units 700 --seed 99000 --slug team-signals-full-table-14-held-out --hypothesis 'On the same fresh deals, of the three nets trained with exploiters, team-signals-full-table-14 loses the least over the held-out teams on the champion, team-signals-full-table-9, and no more than 0.5%.'
```

## Results

3 v 3, 700 duplicate match pairs per opponent, seed 99000. Pool: 14 teams; held out: local-sheriff-table@partner, local-thrifty-table@live, local-caller-table@liar, local-bluffer-table@liar, local-envido-lover-table@live, local-bluff-caller-table@live, local-tuned-table@partner, local-quiet-table@liar+local-falta-lover-table@live, planner:samples=16,share=0.

| Bot                        | Pool  | vs team-signals-full-table-9 | Held out | vs team-signals-full-table-9 | Worst held out                   | Without signals | vs team-signals-full-table-9 | Against team-signals-full-table-9 | p95 ms |
| -------------------------- | ----- | ---------------------------- | -------- | ---------------------------- | -------------------------------- | --------------- | ---------------------------- | --------------------------------- | ------ |
| team-signals-full-table-14 | 91.9% | +0.4% +/- 0.5                | 88.8%    | +0.1% +/- 0.6                | planner:samples=16,share=0 78.1% | 89.9%           | +0.2% +/- 0.5                | 51.4%                             | 0.030  |
| team-signals-full-table-13 | 91.1% | -0.5% +/- 0.5                | 87.2%    | -1.5% +/- 0.6                | planner:samples=16,share=0 76.9% | 88.8%           | -0.9% +/- 0.5                | 48.9%                             | 0.023  |
| team-signals-full-table-12 | 91.2% | -0.4% +/- 0.5                | 88.0%    | -0.7% +/- 0.6                | planner:samples=16,share=0 78.2% | 89.3%           | -0.4% +/- 0.6                | 51.3%                             | 0.023  |

568 s.

## Verdict

Verdict: keep

As predicted: +0.1% +/- 0.6 held out and +0.4% +/- 0.5 over the pool, where team-signals-full-table-13 loses 1.5% and 0.5%, and team-signals-full-table-12 0.7% and 0.4%. Promoted.
