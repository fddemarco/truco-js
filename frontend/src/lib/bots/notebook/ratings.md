# Bot ratings

Elo from a round robin of 22 bots: 1,000 duplicate partido pairs per matchup (partidos to 30), seed 1, 67 s. Anchored on random = 1000; tiers: low below 1200, medium below 1450, high from 1450. Rebuild with `pnpm lab elo`.

| #   | Bot                 | Elo  | +/- | Tier   | Partidos | Won   |
| --- | ------------------- | ---- | --- | ------ | -------- | ----- |
| 1   | rl-partido-nomem    | 1584 | 5   | high   | 40,400   | 80.4% |
| 2   | rl-a2c-ft           | 1570 | 5   | high   | 40,400   | 79.2% |
| 3   | pimc-cards          | 1552 | 10  | high   | 8,400    | 76.6% |
| 4   | odds2-pool-1        | 1540 | 4   | high   | 40,400   | 76.5% |
| 5   | odds-tuned-1        | 1498 | 4   | high   | 40,400   | 72.4% |
| 6   | smart-tuned-1       | 1466 | 4   | high   | 40,400   | 69.1% |
| 7   | rl-partido-nomem~10 | 1450 | 4   | medium | 40,400   | 67.3% |
| 8   | scorekeeper         | 1447 | 4   | medium | 40,400   | 67.1% |
| 9   | mirror              | 1427 | 4   | medium | 40,400   | 64.9% |
| 10  | threshold-tuned-1   | 1410 | 4   | medium | 40,400   | 63.0% |
| 11  | rl-partido-nomem~25 | 1313 | 4   | medium | 40,400   | 52.1% |
| 12  | sheriff             | 1300 | 4   | medium | 40,400   | 50.7% |
| 13  | mentiroso           | 1262 | 4   | medium | 40,400   | 46.4% |
| 14  | caller              | 1249 | 4   | medium | 40,400   | 44.9% |
| 15  | ahorrativo          | 1207 | 4   | medium | 40,400   | 40.5% |
| 16  | maniac              | 1172 | 4   | low    | 40,400   | 36.9% |
| 17  | rl-partido-nomem~50 | 1165 | 4   | low    | 40,400   | 36.2% |
| 18  | envidioso           | 1153 | 4   | low    | 40,400   | 35.1% |
| 19  | prolijo             | 1134 | 4   | low    | 40,400   | 33.3% |
| 20  | random              | 1000 | 5   | low    | 40,400   | 22.5% |
| 21  | cauteloso           | 414  | 12  | low    | 40,400   | 3.7%  |
| 22  | pasivo              | 337  | 13  | low    | 40,400   | 2.4%  |

## Where Elo misses

Elo's predicted win rate is off by 5.3 points on average over the 231 matchups. The worst:

| Matchup                       | Elo predicts | Played |
| ----------------------------- | ------------ | ------ |
| maniac vs prolijo             | 55%          | 20%    |
| odds2-pool-1 vs maniac        | 89%          | 54%    |
| ahorrativo vs maniac          | 55%          | 84%    |
| rl-partido-nomem~10 vs maniac | 83%          | 59%    |
| prolijo vs random             | 68%          | 90%    |
| maniac vs random              | 73%          | 52%    |
| ahorrativo vs envidioso       | 58%          | 39%    |
| rl-partido-nomem vs maniac    | 91%          | 73%    |
