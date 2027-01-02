# 0049 mixed-elo-4

2026-12-14

## Hypothesis

Mixed-strength teams, 2 v 2: every composition of strong (sheriff), medium (bluffer) and weak (tidy) seats, each played solo-minded (the alone signal layer) and team-aware (the partner layer), rated in one round robin. Expected: a team's Elo sits below the mean of its members' (the weakest seat's bad calls commit the whole team, so it drags more than the strongest lifts); the partner layer adds a similar 80-100 Elo to every composition, a bit less where weak seats waste the cover it gives them; a team-aware strong-weak team still loses to a solo-minded strong-strong one.

## Command

```
pnpm lab team elo --players 4 --units 1000 --seed 49 --bots 'local-sheriff@alone+local-sheriff@alone,local-sheriff@alone+local-bluffer@alone,local-sheriff@alone+local-tidy@alone,local-bluffer@alone+local-bluffer@alone,local-bluffer@alone+local-tidy@alone,local-tidy@alone+local-tidy@alone,local-sheriff@partner+local-sheriff@partner,local-sheriff@partner+local-bluffer@partner,local-sheriff@partner+local-tidy@partner,local-bluffer@partner+local-bluffer@partner,local-bluffer@partner+local-tidy@partner,local-tidy@partner+local-tidy@partner' --slug mixed-elo-4 --hypothesis 'Mixed-strength teams, 2 v 2: every composition of strong (sheriff), medium (bluffer) and weak (tidy) seats, each played solo-minded (the alone signal layer) and team-aware (the partner layer), rated in one round robin. Expected: a team'\''s Elo sits below the mean of its members'\'' (the weakest seat'\''s bad calls commit the whole team, so it drags more than the strongest lifts); the partner layer adds a similar 80-100 Elo to every composition, a bit less where weak seats waste the cover it gives them; a team-aware strong-weak team still loses to a solo-minded strong-strong one.'
```

## Results

Elo from a round robin of 12 team bots, 2 v 2: 1,000 duplicate match pairs per matchup, seed 49. Anchored on local-sheriff@alone+local-sheriff@alone = 1000. Elo's predicted win rate is off by 1.6 points on average.

| #   | Bot                                         | Elo  | +/- | Tier | Won   |
| --- | ------------------------------------------- | ---- | --- | ---- | ----- |
| 1   | local-sheriff@partner+local-sheriff@partner | 1039 | 3   | low  | 71.9% |
| 2   | local-sheriff@alone+local-sheriff@alone     | 1000 | 3   | low  | 66.9% |
| 3   | local-sheriff@partner+local-bluffer@partner | 970  | 3   | low  | 62.8% |
| 4   | local-sheriff@alone+local-bluffer@alone     | 930  | 2   | low  | 57.1% |
| 5   | local-sheriff@partner+local-tidy@partner    | 912  | 2   | low  | 54.5% |
| 6   | local-bluffer@partner+local-tidy@partner    | 890  | 2   | low  | 51.4% |
| 7   | local-bluffer@partner+local-bluffer@partner | 881  | 2   | low  | 50.0% |
| 8   | local-bluffer@alone+local-bluffer@alone     | 843  | 2   | low  | 44.4% |
| 9   | local-bluffer@alone+local-tidy@alone        | 828  | 2   | low  | 42.4% |
| 10  | local-sheriff@alone+local-tidy@alone        | 827  | 2   | low  | 42.2% |
| 11  | local-tidy@partner+local-tidy@partner       | 782  | 3   | low  | 35.9% |
| 12  | local-tidy@alone+local-tidy@alone           | 655  | 3   | low  | 20.5% |

18 s.

## Verdict

Verdict: keep

Hypothesis mostly wrong. Solo-minded, SS 1000, MM 843, WW 655; a mixed team rates at or above its members' mean (SM 930 vs 922, SW 827 vs 828, MW 828 vs 749: bluffer's bluffs and tidy's caution cover each other). Team-awareness (the partner layer) is worth most where the weak seats are, not the same everywhere: +39 SS, +40 SM, +38 MM, +62 MW, +85 SW, +127 WW. The layer's cover overrides the weak core's card play, and that is where weak bots lose. A coordinated strong-weak team (912) still loses to solo strong-strong (1000) but beats coordinated medium-medium (881). Elo explains the field to 1.6 points. Keep: benchmarks now use mixed lineups.
