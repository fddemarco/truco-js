# 0050 mixed-elo-6

2026-12-14

## Hypothesis

Mixed-strength teams, 3 v 3: every composition of strong (sheriff), medium (mentiroso) and weak (prolijo) seats, each played solo-minded (the alone seña layer) and team-aware (the socio layer), rated in one round robin. Expected: a team's Elo sits below the mean of its members' (the weakest seat's bad cantos commit the whole team, so it drags more than the strongest lifts); the socio layer adds a similar 80-100 Elo to every composition, a bit less where weak seats waste the cover it gives them; a team-aware strong-weak team still loses to a solo-minded strong-strong one.

## Command

```
pnpm lab team elo --players 6 --units 1000 --seed 49 --bots 'local-sheriff@alone+local-sheriff@alone+local-sheriff@alone,local-sheriff@alone+local-sheriff@alone+local-mentiroso@alone,local-sheriff@alone+local-sheriff@alone+local-prolijo@alone,local-sheriff@alone+local-mentiroso@alone+local-mentiroso@alone,local-sheriff@alone+local-mentiroso@alone+local-prolijo@alone,local-sheriff@alone+local-prolijo@alone+local-prolijo@alone,local-mentiroso@alone+local-mentiroso@alone+local-mentiroso@alone,local-mentiroso@alone+local-mentiroso@alone+local-prolijo@alone,local-mentiroso@alone+local-prolijo@alone+local-prolijo@alone,local-prolijo@alone+local-prolijo@alone+local-prolijo@alone,local-sheriff@socio+local-sheriff@socio+local-sheriff@socio,local-sheriff@socio+local-sheriff@socio+local-mentiroso@socio,local-sheriff@socio+local-sheriff@socio+local-prolijo@socio,local-sheriff@socio+local-mentiroso@socio+local-mentiroso@socio,local-sheriff@socio+local-mentiroso@socio+local-prolijo@socio,local-sheriff@socio+local-prolijo@socio+local-prolijo@socio,local-mentiroso@socio+local-mentiroso@socio+local-mentiroso@socio,local-mentiroso@socio+local-mentiroso@socio+local-prolijo@socio,local-mentiroso@socio+local-prolijo@socio+local-prolijo@socio,local-prolijo@socio+local-prolijo@socio+local-prolijo@socio' --slug mixed-elo-6 --hypothesis 'Mixed-strength teams, 3 v 3: every composition of strong (sheriff), medium (mentiroso) and weak (prolijo) seats, each played solo-minded (the alone seña layer) and team-aware (the socio layer), rated in one round robin. Expected: a team'\''s Elo sits below the mean of its members'\'' (the weakest seat'\''s bad cantos commit the whole team, so it drags more than the strongest lifts); the socio layer adds a similar 80-100 Elo to every composition, a bit less where weak seats waste the cover it gives them; a team-aware strong-weak team still loses to a solo-minded strong-strong one.'
```

## Results

Elo from a round robin of 20 team bots, 3 v 3: 1,000 duplicate partido pairs per matchup, seed 49. Anchored on local-sheriff@alone+local-sheriff@alone+local-sheriff@alone = 1000. Elo's predicted win rate is off by 1.7 points on average.

| #   | Bot                                                               | Elo  | +/- | Tier | Won   |
| --- | ----------------------------------------------------------------- | ---- | --- | ---- | ----- |
| 1   | local-sheriff@socio+local-sheriff@socio+local-sheriff@socio       | 1040 | 2   | low  | 73.6% |
| 2   | local-sheriff@alone+local-sheriff@alone+local-sheriff@alone       | 1000 | 2   | low  | 68.9% |
| 3   | local-sheriff@socio+local-sheriff@socio+local-mentiroso@socio     | 987  | 2   | low  | 67.2% |
| 4   | local-sheriff@alone+local-sheriff@alone+local-mentiroso@alone     | 947  | 2   | low  | 62.0% |
| 5   | local-sheriff@socio+local-sheriff@socio+local-prolijo@socio       | 944  | 2   | low  | 61.6% |
| 6   | local-sheriff@socio+local-mentiroso@socio+local-mentiroso@socio   | 938  | 2   | low  | 60.9% |
| 7   | local-sheriff@socio+local-mentiroso@socio+local-prolijo@socio     | 910  | 2   | low  | 57.0% |
| 8   | local-sheriff@alone+local-mentiroso@alone+local-mentiroso@alone   | 893  | 2   | low  | 54.8% |
| 9   | local-mentiroso@socio+local-mentiroso@socio+local-mentiroso@socio | 874  | 2   | low  | 52.1% |
| 10  | local-sheriff@alone+local-sheriff@alone+local-prolijo@alone       | 873  | 2   | low  | 51.9% |
| 11  | local-mentiroso@socio+local-mentiroso@socio+local-prolijo@socio   | 864  | 2   | low  | 50.7% |
| 12  | local-sheriff@alone+local-mentiroso@alone+local-prolijo@alone     | 847  | 2   | low  | 48.3% |
| 13  | local-sheriff@socio+local-prolijo@socio+local-prolijo@socio       | 838  | 2   | low  | 47.1% |
| 14  | local-mentiroso@alone+local-mentiroso@alone+local-mentiroso@alone | 829  | 2   | low  | 45.9% |
| 15  | local-mentiroso@socio+local-prolijo@socio+local-prolijo@socio     | 813  | 2   | low  | 43.7% |
| 16  | local-mentiroso@alone+local-mentiroso@alone+local-prolijo@alone   | 805  | 2   | low  | 42.5% |
| 17  | local-prolijo@socio+local-prolijo@socio+local-prolijo@socio       | 731  | 2   | low  | 32.9% |
| 18  | local-mentiroso@alone+local-prolijo@alone+local-prolijo@alone     | 725  | 2   | low  | 32.1% |
| 19  | local-sheriff@alone+local-prolijo@alone+local-prolijo@alone       | 723  | 2   | low  | 31.9% |
| 20  | local-prolijo@alone+local-prolijo@alone+local-prolijo@alone       | 552  | 3   | low  | 14.7% |

70 s.

## Verdict

Verdict: keep

Same shape in 3 v 3. Solo: SSS 1000, MMM 829, WWW 552; mixed teams sit slightly above their members' mean (SSW 873 vs 851, SWW 723 vs 701). One master with two novices plays like a medium with two novices when solo-minded (SWW 723, MWW 725): alone, the master's strength barely reaches the team. The socio layer's gain grows with the weak seats: +40 SSS, +40 SSM, +45 MMM, +45 SMM, +59 MMW, +63 SMW, +71 SSW, +88 MWW, +115 SWW, +179 WWW. Coordinated, the master lifts two novices by 115 Elo. Keep.
