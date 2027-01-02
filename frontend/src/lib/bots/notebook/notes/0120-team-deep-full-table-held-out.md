# 0120 team-deep-full-table-held-out

2026-12-26

## Hypothesis

team-deep-full-table keeps at least 15% of matches over local-sheriff@liar on teams it never trained with, and at tables without signals.

## Command

```
pnpm lab team compare team-deep-full-table --players 6 --units 300 --seed 5000 --rows 1 --slug team-deep-full-table-held-out --hypothesis 'team-deep-full-table keeps at least 15% of matches over local-sheriff@liar on teams it never trained with, and at tables without signals.'
```

## Results

3 v 3, 300 duplicate match pairs per opponent, seed 5000. Pool: 14 teams; held out: local-sheriff@partner, local-thrifty@live, local-caller@liar, local-bluffer@liar, local-envido-lover@live, local-bluff-caller@live, local-tuned@partner, local-quiet@liar+local-falta-lover@live, planner:samples=16,share=0.

| Bot                  | Pool  | vs local-sheriff@liar | Held out | vs local-sheriff@liar | Worst held out                   | Without signals | vs local-sheriff@liar | Against local-sheriff@liar | p95 ms |
| -------------------- | ----- | --------------------- | -------- | --------------------- | -------------------------------- | --------------- | --------------------- | -------------------------- | ------ |
| team-deep-full-table | 93.3% | +32.4% +/- 1.3        | 88.4%    | +32.5% +/- 1.5        | planner:samples=16,share=0 56.5% | 93.2%           | +37.0% +/- 1.2        | 93.5%                      | 0.006  |

14 s.

## Verdict

Verdict: keep

Confirmed: +32.5% +/- 1.5 on the held-out teams and +37.0% +/- 1.2 without signals. Against planner-solo at 16 samples, the only held-out team that isn't a threshold bot, it wins 56.5%.
