# 0178 team-signals-full-table-7-held-out

2026-12-29

## Hypothesis

On fresh deals the wide team-signals-full-table-6 and the net of 32 units it taught (team-signals-full-table-7) gain over the held-out teams on team-signals-full-table-3, and beat it head to head.

## Command

```
pnpm lab team compare 'team-signals-full-table-6;team-signals-full-table-7' --vs team-signals-full-table-3 --players 6 --units 1000 --seed 21000 --rows 1 --slug team-signals-full-table-7-held-out --hypothesis 'On fresh deals the wide team-signals-full-table-6 and the net of 32 units it taught (team-signals-full-table-7) gain over the held-out teams on team-signals-full-table-3, and beat it head to head.'
```

## Results

3 v 3, 1,000 duplicate match pairs per opponent, seed 21000. Pool: 14 teams; held out: local-sheriff-table@partner, local-thrifty-table@live, local-caller-table@liar, local-bluffer-table@liar, local-envido-lover-table@live, local-bluff-caller-table@live, local-tuned-table@partner, local-quiet-table@liar+local-falta-lover-table@live, planner:samples=16,share=0.

| Bot                       | Pool  | vs team-signals-full-table-3 | Held out | vs team-signals-full-table-3 | Worst held out                   | Without signals | vs team-signals-full-table-3 | Against team-signals-full-table-3 | p95 ms |
| ------------------------- | ----- | ---------------------------- | -------- | ---------------------------- | -------------------------------- | --------------- | ---------------------------- | --------------------------------- | ------ |
| team-signals-full-table-6 | 91.2% | +1.8% +/- 0.4                | 88.5%    | +1.9% +/- 0.5                | planner:samples=16,share=0 77.5% | 90.0%           | +2.0% +/- 0.5                | 56.5%                             | 0.021  |
| team-signals-full-table-7 | 91.2% | +1.7% +/- 0.4                | 88.4%    | +1.8% +/- 0.5                | planner:samples=16,share=0 75.0% | 89.9%           | +1.8% +/- 0.5                | 52.8%                             | 0.008  |

169 s.

## Verdict

Verdict: keep

Holds: the wide one +1.9% +/- 0.5 and 56.5% head to head, the taught one +1.8% +/- 0.5 and 52.8%.
