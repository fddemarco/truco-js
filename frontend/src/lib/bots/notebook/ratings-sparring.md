# Bot ratings

Elo from a round robin of 27 bots: 500 duplicate partido pairs per matchup (partidos to 30), seed 1, 313 s. Anchored on random = 1000; tiers: low below 1200, medium below 1450, high from 1450. Rebuild with `pnpm lab elo`.

| #   | Bot               | Elo  | +/- | Tier   | Partidos | Won   |
| --- | ----------------- | ---- | --- | ------ | -------- | ----- |
| 1   | rl-maniac2-mem    | 1604 | 6   | high   | 25,300   | 81.7% |
| 2   | rl-partido-nomem  | 1582 | 6   | high   | 25,300   | 79.9% |
| 3   | rl-a2c-ft         | 1562 | 6   | high   | 25,300   | 78.1% |
| 4   | pimc-cards        | 1560 | 10  | high   | 7,800    | 77.2% |
| 5   | odds2-pool-1      | 1514 | 5   | high   | 25,300   | 73.6% |
| 6   | odds-tuned-1      | 1500 | 5   | high   | 25,300   | 72.1% |
| 7   | smart-tuned-1     | 1480 | 5   | high   | 25,300   | 70.1% |
| 8   | rl-maniac2-mem~10 | 1448 | 5   | medium | 25,300   | 66.7% |
| 9   | scorekeeper       | 1442 | 5   | medium | 25,300   | 66.0% |
| 10  | threshold-tuned-1 | 1439 | 5   | medium | 25,300   | 65.7% |
| 11  | mirror            | 1426 | 5   | medium | 25,300   | 64.3% |
| 12  | trampero          | 1336 | 5   | medium | 25,300   | 54.1% |
| 13  | sheriff           | 1311 | 5   | medium | 25,300   | 51.2% |
| 14  | rl-maniac2-mem~25 | 1306 | 5   | medium | 25,300   | 50.6% |
| 15  | mentiroso         | 1278 | 5   | medium | 25,300   | 47.4% |
| 16  | caller            | 1254 | 5   | medium | 25,300   | 44.7% |
| 17  | shover            | 1243 | 5   | medium | 25,300   | 43.6% |
| 18  | calculista        | 1242 | 5   | medium | 25,300   | 43.5% |
| 19  | ahorrativo        | 1226 | 5   | medium | 25,300   | 41.6% |
| 20  | envidioso         | 1176 | 5   | low    | 25,300   | 36.4% |
| 21  | maniac            | 1151 | 5   | low    | 25,300   | 33.8% |
| 22  | rl-maniac2-mem~50 | 1150 | 5   | low    | 25,300   | 33.7% |
| 23  | camaleon          | 1150 | 5   | low    | 25,300   | 33.7% |
| 24  | prolijo           | 1142 | 5   | low    | 25,300   | 32.9% |
| 25  | random            | 1000 | 6   | low    | 25,300   | 21.1% |
| 26  | cauteloso         | 411  | 17  | low    | 25,300   | 3.0%  |
| 27  | pasivo            | 336  | 18  | low    | 25,300   | 1.9%  |

## Where Elo misses

Elo's predicted win rate is off by 6.3 points on average over the 351 matchups. The worst:

| Matchup                  | Elo predicts | Played |
| ------------------------ | ------------ | ------ |
| calculista vs envidioso  | 59%          | 14%    |
| odds2-pool-1 vs maniac   | 89%          | 51%    |
| trampero vs caller       | 62%          | 25%    |
| maniac vs prolijo        | 51%          | 20%    |
| odds2-pool-1 vs trampero | 74%          | 44%    |
| shover vs calculista     | 50%          | 79%    |
| camaleon vs prolijo      | 51%          | 23%    |
| caller vs calculista     | 52%          | 24%    |
