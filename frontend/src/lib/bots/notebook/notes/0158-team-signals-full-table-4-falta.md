# 0158 team-signals-full-table-4-falta

2026-12-29

## Hypothesis

The net trained with more of the search bot (team-signals-full-table-4) sings no more faltas out of nothing than the current champion (team-signals-full-table-3).

## Command

```
pnpm lab team falta 'team-signals-full-table-3;team-signals-full-table-4' --players 6 --units 2000 --seed 14003 --slug team-signals-full-table-4-falta --hypothesis 'The net trained with more of the search bot (team-signals-full-table-4) sings no more faltas out of nothing than the current champion (team-signals-full-table-3).'
```

## Results

3 v 3, 2,000 matches per rival, seed 14003. Faltas a match, all and sung out of nothing; the team's best tally; how many were wanted, and won when wanted.

| Bot                       | Rival                                   | Won | Hands | Faltas | Out of nothing | Tally | Wanted | Won |
| ------------------------- | --------------------------------------- | --- | ----- | ------ | -------------- | ----- | ------ | --- |
| team-signals-full-table-3 | partner                                 | 94% | 16.0  | 1.11   | 0.93           | 28.0  | 37%    | 53% |
| team-signals-full-table-3 | local-sheriff-table@live                | 88% | 13.4  | 1.29   | 0.97           | 28.3  | 45%    | 56% |
| team-signals-full-table-3 | reads-falta/90/local-sheriff-table@live | 88% | 15.1  | 1.60   | 1.22           | 28.1  | 47%    | 50% |
| team-signals-full-table-4 | partner                                 | 91% | 16.3  | 1.26   | 1.05           | 28.2  | 37%    | 55% |
| team-signals-full-table-4 | local-sheriff-table@live                | 85% | 13.4  | 1.28   | 1.01           | 28.5  | 47%    | 56% |
| team-signals-full-table-4 | reads-falta/90/local-sheriff-table@live | 88% | 15.4  | 1.80   | 1.39           | 28.3  | 40%    | 52% |

15 s.

## Verdict

Verdict: drop

Refuted: out of nothing it sings as many or more (1.05, 1.01 and 1.39 a match, before 0.93, 0.97 and 1.22).
