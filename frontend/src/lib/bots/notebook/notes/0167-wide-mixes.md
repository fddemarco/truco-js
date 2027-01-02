# 0167 wide-mixes

2026-12-29

## Hypothesis

Of the two mixes, the strong one wins more head to head against team-signals-full-table-3 and the even one more over the held-out teams.

## Command

```
pnpm lab team compare 'wide-even;wide-strong' --vs team-signals-full-table-3 --players 6 --units 700 --seed 26000 --slug wide-mixes --hypothesis 'Of the two mixes, the strong one wins more head to head against team-signals-full-table-3 and the even one more over the held-out teams.'
```

## Results

3 v 3, 700 duplicate match pairs per opponent, seed 26000. Pool: 14 teams; held out: local-sheriff-table@partner, local-thrifty-table@live, local-caller-table@liar, local-bluffer-table@liar, local-envido-lover-table@live, local-bluff-caller-table@live, local-tuned-table@partner, local-quiet-table@liar+local-falta-lover-table@live, planner:samples=16,share=0.

| Bot         | Pool  | vs team-signals-full-table-3 | Held out | vs team-signals-full-table-3 | Worst held out                   | Without signals | vs team-signals-full-table-3 | Against team-signals-full-table-3 | p95 ms |
| ----------- | ----- | ---------------------------- | -------- | ---------------------------- | -------------------------------- | --------------- | ---------------------------- | --------------------------------- | ------ |
| wide-even   | 90.1% | +0.4% +/- 0.5                | 87.4%    | +0.2% +/- 0.6                | planner:samples=16,share=0 75.9% | 88.9%           | +0.5% +/- 0.5                | 55.3%                             | 0.021  |
| wide-strong | 87.1% | -2.7% +/- 0.6                | 84.5%    | -2.7% +/- 0.7                | planner:samples=16,share=0 73.5% | 85.6%           | -2.8% +/- 0.7                | 56.2%                             | 0.021  |

133 s.

## Verdict

Verdict: keep

Holds, but the strong mix gains only 1 point more head to head and pays 3 for it over the held-out teams.
