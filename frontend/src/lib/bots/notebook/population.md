# Bot ratings

Elo from a round robin of 11 bots: 500 duplicate partido pairs per matchup (partidos to 30), seed 1, 13 s. Anchored on random = 1000; tiers: low below 1200, medium below 1450, high from 1450. Rebuild with `pnpm lab elo`.

| #   | Bot            | Elo  | +/- | Tier | Partidos | Won   |
| --- | -------------- | ---- | --- | ---- | -------- | ----- |
| 1   | hunter3        | 1093 | 7   | low  | 10,000   | 64.6% |
| 2   | hunter2        | 1071 | 7   | low  | 10,000   | 61.3% |
| 3   | rl-magnet      | 1019 | 7   | low  | 10,000   | 53.5% |
| 4   | rl-league      | 1017 | 7   | low  | 10,000   | 53.2% |
| 5   | rl-maniac2-mem | 1011 | 7   | low  | 10,000   | 52.3% |
| 6   | rl-pfsp        | 999  | 7   | low  | 10,000   | 50.3% |
| 7   | es-pfsp        | 997  | 7   | low  | 10,000   | 50.0% |
| 8   | hunter         | 997  | 7   | low  | 10,000   | 50.0% |
| 9   | odds2-pool-1   | 942  | 7   | low  | 10,000   | 41.7% |
| 10  | maniac         | 909  | 7   | low  | 10,000   | 36.7% |
| 11  | smart-tuned-1  | 905  | 7   | low  | 10,000   | 36.2% |

## Where Elo misses

Elo's predicted win rate is off by 13.8 points on average over the 55 matchups. The worst:

| Matchup                 | Elo predicts | Played |
| ----------------------- | ------------ | ------ |
| hunter2 vs maniac       | 72%          | 7%     |
| hunter3 vs maniac       | 74%          | 19%    |
| hunter vs maniac        | 62%          | 27%    |
| maniac vs smart-tuned-1 | 50%          | 17%    |
| rl-pfsp vs maniac       | 63%          | 91%    |
| hunter2 vs es-pfsp      | 60%          | 88%    |
| hunter2 vs rl-league    | 58%          | 85%    |
| hunter3 vs rl-league    | 61%          | 87%    |
