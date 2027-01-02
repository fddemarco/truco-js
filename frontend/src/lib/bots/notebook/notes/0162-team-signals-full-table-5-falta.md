# 0162 team-signals-full-table-5-falta

2026-12-29

## Hypothesis

team-signals-full-table-5 sings no more faltas out of nothing than the current champion (team-signals-full-table-3).

## Command

```
pnpm lab team falta 'team-signals-full-table-3;team-signals-full-table-5' --players 6 --units 2000 --seed 14003 --slug team-signals-full-table-5-falta --hypothesis 'team-signals-full-table-5 sings no more faltas out of nothing than the current champion (team-signals-full-table-3).'
```

## Results

3 v 3, 2,000 matches per rival, seed 14003. Faltas a match, all and sung out of nothing; the team's best tally; how many were wanted, and won when wanted.

| Bot                       | Rival                                   | Won | Hands | Faltas | Out of nothing | Tally | Wanted | Won |
| ------------------------- | --------------------------------------- | --- | ----- | ------ | -------------- | ----- | ------ | --- |
| team-signals-full-table-3 | partner                                 | 94% | 16.0  | 1.11   | 0.93           | 28.0  | 37%    | 53% |
| team-signals-full-table-3 | local-sheriff-table@live                | 88% | 13.4  | 1.29   | 0.97           | 28.3  | 45%    | 56% |
| team-signals-full-table-3 | reads-falta/90/local-sheriff-table@live | 88% | 15.1  | 1.60   | 1.22           | 28.1  | 47%    | 50% |
| team-signals-full-table-5 | partner                                 | 94% | 16.2  | 1.06   | 0.88           | 28.4  | 38%    | 56% |
| team-signals-full-table-5 | local-sheriff-table@live                | 88% | 13.3  | 1.19   | 0.92           | 28.8  | 45%    | 59% |
| team-signals-full-table-5 | reads-falta/90/local-sheriff-table@live | 88% | 15.1  | 1.48   | 1.11           | 28.1  | 45%    | 54% |

22 s.

## Verdict

Verdict: keep

Holds: 0.88, 0.92 and 1.11 faltas out of nothing a match, the champion 0.93, 0.97 and 1.22.
