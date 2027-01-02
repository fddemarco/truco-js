# 0159 team-signals-full-table-4-held-out

2026-12-29

## Hypothesis

On fresh deals the new net wins back at least 4% of matches against the search bot, loses nothing to the current champion (team-signals-full-table-3) over the held-out teams, and beats it head to head.

## Command

```
pnpm lab team compare team-signals-full-table-4 --vs team-signals-full-table-3 --players 6 --units 1000 --rows 1 --seed 21000 --slug team-signals-full-table-4-held-out --hypothesis 'On fresh deals the new net wins back at least 4% of matches against the search bot, loses nothing to the current champion (team-signals-full-table-3) over the held-out teams, and beats it head to head.'
```

## Results

3 v 3, 1,000 duplicate match pairs per opponent, seed 21000. Pool: 14 teams; held out: local-sheriff-table@partner, local-thrifty-table@live, local-caller-table@liar, local-bluffer-table@liar, local-envido-lover-table@live, local-bluff-caller-table@live, local-tuned-table@partner, local-quiet-table@liar+local-falta-lover-table@live, planner:samples=16,share=0.

| Bot                       | Pool  | vs team-signals-full-table-3 | Held out | vs team-signals-full-table-3 | Worst held out                      | Without signals | vs team-signals-full-table-3 | Against team-signals-full-table-3 | p95 ms |
| ------------------------- | ----- | ---------------------------- | -------- | ---------------------------- | ----------------------------------- | --------------- | ---------------------------- | --------------------------------- | ------ |
| team-signals-full-table-4 | 87.9% | -1.6% +/- 0.5                | 85.2%    | -1.4% +/- 0.5                | local-envido-lover-table@live 77.8% | 86.6%           | -1.5% +/- 0.5                | 56.9%                             | 0.008  |

73 s.

## Verdict

Verdict: drop

Refuted in part: +4.7% +/- 2.1 against the search bot and 56.9% head to head, but -1.4% +/- 0.5 over the held-out teams, every rule bot among them lower.
