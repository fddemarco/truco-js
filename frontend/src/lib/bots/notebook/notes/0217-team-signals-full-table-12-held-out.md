# 0217 team-signals-full-table-12-held-out

2026-12-30

## Hypothesis

On fresh deals the net that met its exploiter loses no more than 0.5% over the held-out teams on the champion, team-signals-full-table-9, and no less than half of the matches head to head.

## Command

```
pnpm lab team compare team-signals-full-table-12 --vs team-signals-full-table-9 --players 6 --units 700 --seed 93000 --rows 1 --slug team-signals-full-table-12-held-out --hypothesis 'On fresh deals the net that met its exploiter loses no more than 0.5% over the held-out teams on the champion, team-signals-full-table-9, and no less than half of the matches head to head.'
```

## Results

3 v 3, 700 duplicate match pairs per opponent, seed 93000. Pool: 14 teams; held out: local-sheriff-table@partner, local-thrifty-table@live, local-caller-table@liar, local-bluffer-table@liar, local-envido-lover-table@live, local-bluff-caller-table@live, local-tuned-table@partner, local-quiet-table@liar+local-falta-lover-table@live, planner:samples=16,share=0.

| Bot                        | Pool  | vs team-signals-full-table-9 | Held out | vs team-signals-full-table-9 | Worst held out                   | Without signals | vs team-signals-full-table-9 | Against team-signals-full-table-9 | p95 ms |
| -------------------------- | ----- | ---------------------------- | -------- | ---------------------------- | -------------------------------- | --------------- | ---------------------------- | --------------------------------- | ------ |
| team-signals-full-table-12 | 91.6% | -0.2% +/- 0.5                | 89.0%    | -0.4% +/- 0.6                | planner:samples=16,share=0 77.2% | 90.6%           | +0.1% +/- 0.5                | 48.4%                             | 0.033  |

215 s.

## Verdict

Verdict: keep

-0.4% +/- 0.6 held out, -0.2% +/- 0.5 over the pool. Head to head 48.4% on these 700 pairs and 51.4% +/- 1.1 on 2,500 (seed 92000): level with the champion.
