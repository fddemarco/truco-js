# 0151 team-signals-pairs-4-falta

2026-12-29

## Hypothesis

The new net sings the falta envido out of nothing at most half as often as the current champion (team-signals-pairs-2).

## Command

```
pnpm lab team falta 'team-signals-pairs;team-signals-pairs-2;team-signals-pairs-4' --players 4 --units 2000 --seed 14002 --slug team-signals-pairs-4-falta --hypothesis 'The new net sings the falta envido out of nothing at most half as often as the current champion (team-signals-pairs-2).'
```

## Results

2 v 2, 2,000 matches per rival, seed 14002. Faltas a match, all and sung out of nothing; the team's best tally; how many were wanted, and won when wanted.

| Bot                  | Rival                                   | Won | Hands | Faltas | Out of nothing | Tally | Wanted | Won |
| -------------------- | --------------------------------------- | --- | ----- | ------ | -------------- | ----- | ------ | --- |
| team-signals-pairs   | partner                                 | 92% | 19.1  | 0.47   | 0.08           | 26.2  | 46%    | 45% |
| team-signals-pairs   | local-sheriff-table@live                | 86% | 15.3  | 0.53   | 0.06           | 27.6  | 58%    | 45% |
| team-signals-pairs   | reads-falta/90/local-sheriff-table@live | 85% | 15.6  | 0.58   | 0.07           | 27.1  | 65%    | 42% |
| team-signals-pairs-2 | partner                                 | 94% | 16.7  | 1.50   | 1.28           | 28.2  | 31%    | 65% |
| team-signals-pairs-2 | local-sheriff-table@live                | 87% | 13.6  | 1.34   | 1.09           | 28.2  | 42%    | 68% |
| team-signals-pairs-2 | reads-falta/90/local-sheriff-table@live | 82% | 15.8  | 1.62   | 1.30           | 28.2  | 42%    | 54% |
| team-signals-pairs-4 | partner                                 | 95% | 18.4  | 0.71   | 0.49           | 25.7  | 35%    | 48% |
| team-signals-pairs-4 | local-sheriff-table@live                | 88% | 15.2  | 0.85   | 0.54           | 26.4  | 46%    | 53% |
| team-signals-pairs-4 | reads-falta/90/local-sheriff-table@live | 90% | 16.1  | 0.96   | 0.59           | 26.2  | 63%    | 56% |

14 s.

## Verdict

Verdict: keep

Confirmed: 0.49, 0.54 and 0.59 faltas out of nothing a match, from 1.28, 1.09 and 1.30.
