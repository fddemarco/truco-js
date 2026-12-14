# 0041 team-coordination-4

2026-12-14

## Hypothesis

Coordination is worth more than 3% of partidos in 2v2: socio (signals its best card and buen envido, reads its partners' señas, covers a partner's winning card, reads leaked rival señas) beats the same bot with all four off (socio-alone) over the team pool

## Command

```
pnpm lab team eval socio --vs socio-alone --players 4 --units 2000 --seed 41 --slug team-coordination-4 --hypothesis 'Coordination is worth more than 3% of partidos in 2v2: socio (signals its best card and buen envido, reads its partners'\'' señas, covers a partner'\''s winning card, reads leaked rival señas) beats the same bot with all four off (socio-alone) over the team pool'
```

## Results

**socio vs socio-alone (2 v 2): +10.4% +/- 0.4**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 41.

| Opponent        | socio | socio-alone | Difference     |
| --------------- | ----- | ----------- | -------------- |
| team-random     | 84.8% | 81.7%       | +3.1% +/- 0.8  |
| local-prolijo   | 60.7% | 50.0%       | +10.7% +/- 0.9 |
| local-envidioso | 45.0% | 39.0%       | +5.9% +/- 0.7  |
| local-mentiroso | 40.2% | 22.6%       | +17.5% +/- 1.2 |
| local-sheriff   | 23.4% | 8.9%        | +14.5% +/- 1.0 |
| socio-alone     | 60.7% | 50.0%       | +10.7% +/- 0.9 |
| pool            | 52.5% | 42.0%       | +10.4% +/- 0.4 |

5 s.

## Verdict

Verdict: keep

socio beats the same bot with coordination off by 10.4% in 2v2 (fresh seed 41, +/- 0.4): coordination is worth a lot; note 0043 shows where it comes from.
