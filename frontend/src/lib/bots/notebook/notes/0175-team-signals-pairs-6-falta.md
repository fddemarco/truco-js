# 0175 team-signals-pairs-6-falta

2026-12-29

## Hypothesis

team-signals-pairs-6 sings no more faltas out of nothing than the current champion (team-signals-pairs-4).

## Command

```
pnpm lab team falta 'team-signals-pairs-4;team-signals-pairs-6' --players 4 --units 2000 --seed 14003 --slug team-signals-pairs-6-falta --hypothesis 'team-signals-pairs-6 sings no more faltas out of nothing than the current champion (team-signals-pairs-4).'
```

## Results

2 v 2, 2,000 matches per rival, seed 14003. Faltas a match, all and sung out of nothing; the team's best tally; how many were wanted, and won when wanted.

| Bot                  | Rival                                   | Won | Hands | Faltas | Out of nothing | Tally | Wanted | Won |
| -------------------- | --------------------------------------- | --- | ----- | ------ | -------------- | ----- | ------ | --- |
| team-signals-pairs-4 | partner                                 | 95% | 18.7  | 0.73   | 0.51           | 26.1  | 37%    | 46% |
| team-signals-pairs-4 | local-sheriff-table@live                | 90% | 15.3  | 0.86   | 0.53           | 26.2  | 49%    | 53% |
| team-signals-pairs-4 | reads-falta/90/local-sheriff-table@live | 91% | 16.0  | 0.98   | 0.58           | 26.4  | 60%    | 54% |
| team-signals-pairs-6 | partner                                 | 97% | 18.4  | 0.72   | 0.57           | 26.8  | 34%    | 53% |
| team-signals-pairs-6 | local-sheriff-table@live                | 90% | 15.0  | 0.82   | 0.55           | 27.3  | 44%    | 57% |
| team-signals-pairs-6 | reads-falta/90/local-sheriff-table@live | 91% | 15.9  | 0.95   | 0.66           | 27.3  | 56%    | 56% |

11 s.

## Verdict

Verdict: drop

Refuted by little: 0.57, 0.55 and 0.66 a match, the old champion 0.51, 0.53 and 0.58.
