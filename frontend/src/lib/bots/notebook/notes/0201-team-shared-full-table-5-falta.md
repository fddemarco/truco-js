# 0201 team-shared-full-table-5-falta

2026-12-30

## Hypothesis

The long run with the falta penalty sings the falta out of nothing no more often than the champion, team-shared-full-table-2.

## Command

```
pnpm lab team falta 'team-shared-full-table-5;team-shared-full-table-4;team-shared-full-table-2' --players 6 --rivals 'local-sheriff-table@oracle;reads-falta/90/local-sheriff-table@oracle' --units 1500 --slug team-shared-full-table-5-falta --hypothesis 'The long run with the falta penalty sings the falta out of nothing no more often than the champion, team-shared-full-table-2.'
```

## Results

3 v 3, 1,500 matches per rival, seed 1. Faltas a match, all and sung out of nothing; the team's best tally; how many were wanted, and won when wanted.

| Bot                      | Rival                                     | Won | Hands | Faltas | Out of nothing | Tally | Wanted | Won |
| ------------------------ | ----------------------------------------- | --- | ----- | ------ | -------------- | ----- | ------ | --- |
| team-shared-full-table-5 | local-sheriff-table@oracle                | 97% | 12.0  | 0.75   | 0.55           | 30.2  | 67%    | 89% |
| team-shared-full-table-5 | reads-falta/90/local-sheriff-table@oracle | 94% | 13.7  | 0.92   | 0.70           | 30.2  | 46%    | 83% |
| team-shared-full-table-4 | local-sheriff-table@oracle                | 96% | 11.7  | 0.90   | 0.62           | 29.8  | 70%    | 77% |
| team-shared-full-table-4 | reads-falta/90/local-sheriff-table@oracle | 92% | 14.3  | 1.17   | 0.80           | 29.7  | 44%    | 63% |
| team-shared-full-table-2 | local-sheriff-table@oracle                | 97% | 11.2  | 0.95   | 0.62           | 30.7  | 70%    | 86% |
| team-shared-full-table-2 | reads-falta/90/local-sheriff-table@oracle | 92% | 14.4  | 1.38   | 0.87           | 30.3  | 40%    | 68% |

16 s.

## Verdict

Verdict: keep

Fewer: 0.55 and 0.70 out of nothing against 0.62 and 0.87, and it wins 89% and 83% of the ones wanted (86% and 68%).
