# 0042 team-coordination-6

2026-12-14

## Hypothesis

Coordination is worth more than 3% of partidos in 3v3: socio (signals its best card and buen envido, reads its partners' señas, covers a partner's winning card, reads leaked rival señas) beats the same bot with all four off (socio-alone) over the team pool

## Command

```
pnpm lab team eval socio --vs socio-alone --players 6 --units 2000 --seed 41 --slug team-coordination-6 --hypothesis 'Coordination is worth more than 3% of partidos in 3v3: socio (signals its best card and buen envido, reads its partners'\'' señas, covers a partner'\''s winning card, reads leaked rival señas) beats the same bot with all four off (socio-alone) over the team pool'
```

## Results

**socio vs socio-alone (3 v 3): +12.7% +/- 0.4**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 41.

| Opponent        | socio | socio-alone | Difference     |
| --------------- | ----- | ----------- | -------------- |
| team-random     | 79.9% | 75.8%       | +4.1% +/- 0.9  |
| local-prolijo   | 64.5% | 50.0%       | +14.4% +/- 1.0 |
| local-envidioso | 39.6% | 31.5%       | +8.1% +/- 0.9  |
| local-mentiroso | 34.4% | 14.4%       | +20.1% +/- 1.3 |
| local-sheriff   | 17.6% | 2.8%        | +14.9% +/- 1.0 |
| socio-alone     | 64.5% | 50.0%       | +14.4% +/- 1.0 |
| pool            | 50.1% | 37.4%       | +12.7% +/- 0.4 |

7 s.

## Verdict

Verdict: keep

socio beats the same bot with coordination off by 12.7% in 3v3 (fresh seed 41, +/- 0.4): coordination is worth a lot; note 0043 shows where it comes from.
