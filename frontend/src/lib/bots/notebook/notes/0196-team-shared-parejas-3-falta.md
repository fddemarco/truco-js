# 0196 team-shared-parejas-3-falta

2026-12-30

## Hypothesis

The wide 2 v 2 net that shares its cards sings the falta envido out of nothing no more often than the champion, team-shared-parejas-2.

## Command

```
pnpm lab team falta 'team-shared-parejas-3;team-shared-parejas-2' --players 4 --rivals 'local-sheriff-table@oracle;reads-falta/90/local-sheriff-table@oracle' --units 1000 --slug team-shared-parejas-3-falta --hypothesis 'The wide 2 v 2 net that shares its cards sings the falta envido out of nothing no more often than the champion, team-shared-parejas-2.'
```

## Results

2 v 2, 1,000 partidos per rival, seed 1. Faltas a partido, all and sung out of nothing; the team's best tanto; how many were wanted, and won when wanted.

| Bot                   | Rival                                     | Won | Manos | Faltas | Out of nothing | Tanto | Wanted | Won |
| --------------------- | ----------------------------------------- | --- | ----- | ------ | -------------- | ----- | ------ | --- |
| team-shared-parejas-3 | local-sheriff-table@oracle                | 90% | 15.3  | 0.62   | 0.28           | 27.3  | 73%    | 62% |
| team-shared-parejas-3 | reads-falta/90/local-sheriff-table@oracle | 91% | 15.8  | 0.63   | 0.31           | 26.7  | 85%    | 63% |
| team-shared-parejas-2 | local-sheriff-table@oracle                | 86% | 14.8  | 0.50   | 0.22           | 26.7  | 81%    | 55% |
| team-shared-parejas-2 | reads-falta/90/local-sheriff-table@oracle | 88% | 14.8  | 0.54   | 0.25           | 26.1  | 100%   | 59% |

6 s.

## Verdict

Verdict: iterate

A little more often: 0.28 and 0.31 a partido against the champion's 0.22 and 0.25, though they win more when wanted (62% and 63% against 55% and 59%). A short round with the falta penalty comes before promoting it.
