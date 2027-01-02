# 0050 mixed-elo-6

2026-12-14

## Hypothesis

Mixed-strength teams, 3 v 3: every composition of strong (sheriff), medium (bluffer) and weak (tidy) seats, each played solo-minded (the alone signal layer) and team-aware (the partner layer), rated in one round robin. Expected: a team's Elo sits below the mean of its members' (the weakest seat's bad calls commit the whole team, so it drags more than the strongest lifts); the partner layer adds a similar 80-100 Elo to every composition, a bit less where weak seats waste the cover it gives them; a team-aware strong-weak team still loses to a solo-minded strong-strong one.

## Command

```
pnpm lab team elo --players 6 --units 1000 --seed 49 --bots 'local-sheriff@alone+local-sheriff@alone+local-sheriff@alone,local-sheriff@alone+local-sheriff@alone+local-bluffer@alone,local-sheriff@alone+local-sheriff@alone+local-tidy@alone,local-sheriff@alone+local-bluffer@alone+local-bluffer@alone,local-sheriff@alone+local-bluffer@alone+local-tidy@alone,local-sheriff@alone+local-tidy@alone+local-tidy@alone,local-bluffer@alone+local-bluffer@alone+local-bluffer@alone,local-bluffer@alone+local-bluffer@alone+local-tidy@alone,local-bluffer@alone+local-tidy@alone+local-tidy@alone,local-tidy@alone+local-tidy@alone+local-tidy@alone,local-sheriff@partner+local-sheriff@partner+local-sheriff@partner,local-sheriff@partner+local-sheriff@partner+local-bluffer@partner,local-sheriff@partner+local-sheriff@partner+local-tidy@partner,local-sheriff@partner+local-bluffer@partner+local-bluffer@partner,local-sheriff@partner+local-bluffer@partner+local-tidy@partner,local-sheriff@partner+local-tidy@partner+local-tidy@partner,local-bluffer@partner+local-bluffer@partner+local-bluffer@partner,local-bluffer@partner+local-bluffer@partner+local-tidy@partner,local-bluffer@partner+local-tidy@partner+local-tidy@partner,local-tidy@partner+local-tidy@partner+local-tidy@partner' --slug mixed-elo-6 --hypothesis 'Mixed-strength teams, 3 v 3: every composition of strong (sheriff), medium (bluffer) and weak (tidy) seats, each played solo-minded (the alone signal layer) and team-aware (the partner layer), rated in one round robin. Expected: a team'\''s Elo sits below the mean of its members'\'' (the weakest seat'\''s bad calls commit the whole team, so it drags more than the strongest lifts); the partner layer adds a similar 80-100 Elo to every composition, a bit less where weak seats waste the cover it gives them; a team-aware strong-weak team still loses to a solo-minded strong-strong one.'
```

## Results

Elo from a round robin of 20 team bots, 3 v 3: 1,000 duplicate match pairs per matchup, seed 49. Anchored on local-sheriff@alone+local-sheriff@alone+local-sheriff@alone = 1000. Elo's predicted win rate is off by 1.7 points on average.

| #   | Bot                                                               | Elo  | +/- | Tier | Won   |
| --- | ----------------------------------------------------------------- | ---- | --- | ---- | ----- |
| 1   | local-sheriff@partner+local-sheriff@partner+local-sheriff@partner | 1040 | 2   | low  | 73.6% |
| 2   | local-sheriff@alone+local-sheriff@alone+local-sheriff@alone       | 1000 | 2   | low  | 68.9% |
| 3   | local-sheriff@partner+local-sheriff@partner+local-bluffer@partner | 987  | 2   | low  | 67.2% |
| 4   | local-sheriff@alone+local-sheriff@alone+local-bluffer@alone       | 947  | 2   | low  | 62.0% |
| 5   | local-sheriff@partner+local-sheriff@partner+local-tidy@partner    | 944  | 2   | low  | 61.6% |
| 6   | local-sheriff@partner+local-bluffer@partner+local-bluffer@partner | 938  | 2   | low  | 60.9% |
| 7   | local-sheriff@partner+local-bluffer@partner+local-tidy@partner    | 910  | 2   | low  | 57.0% |
| 8   | local-sheriff@alone+local-bluffer@alone+local-bluffer@alone       | 893  | 2   | low  | 54.8% |
| 9   | local-bluffer@partner+local-bluffer@partner+local-bluffer@partner | 874  | 2   | low  | 52.1% |
| 10  | local-sheriff@alone+local-sheriff@alone+local-tidy@alone          | 873  | 2   | low  | 51.9% |
| 11  | local-bluffer@partner+local-bluffer@partner+local-tidy@partner    | 864  | 2   | low  | 50.7% |
| 12  | local-sheriff@alone+local-bluffer@alone+local-tidy@alone          | 847  | 2   | low  | 48.3% |
| 13  | local-sheriff@partner+local-tidy@partner+local-tidy@partner       | 838  | 2   | low  | 47.1% |
| 14  | local-bluffer@alone+local-bluffer@alone+local-bluffer@alone       | 829  | 2   | low  | 45.9% |
| 15  | local-bluffer@partner+local-tidy@partner+local-tidy@partner       | 813  | 2   | low  | 43.7% |
| 16  | local-bluffer@alone+local-bluffer@alone+local-tidy@alone          | 805  | 2   | low  | 42.5% |
| 17  | local-tidy@partner+local-tidy@partner+local-tidy@partner          | 731  | 2   | low  | 32.9% |
| 18  | local-bluffer@alone+local-tidy@alone+local-tidy@alone             | 725  | 2   | low  | 32.1% |
| 19  | local-sheriff@alone+local-tidy@alone+local-tidy@alone             | 723  | 2   | low  | 31.9% |
| 20  | local-tidy@alone+local-tidy@alone+local-tidy@alone                | 552  | 3   | low  | 14.7% |

70 s.

## Verdict

Verdict: keep

Same shape in 3 v 3. Solo: SSS 1000, MMM 829, WWW 552; mixed teams sit slightly above their members' mean (SSW 873 vs 851, SWW 723 vs 701). One master with two novices plays like a medium with two novices when solo-minded (SWW 723, MWW 725): alone, the master's strength barely reaches the team. The partner layer's gain grows with the weak seats: +40 SSS, +40 SSM, +45 MMM, +45 SMM, +59 MMW, +63 SMW, +71 SSW, +88 MWW, +115 SWW, +179 WWW. Coordinated, the master lifts two novices by 115 Elo. Keep.
