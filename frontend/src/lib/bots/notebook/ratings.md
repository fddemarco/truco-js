# Bot ratings

Elo from a round robin of 29 bots: 500 duplicate partido pairs per matchup (partidos to 30), seed 1, 393 s. Anchored on random = 1000; tiers: low below 1200, medium below 1450, high from 1450. Rebuild with `pnpm lab elo`.

| #   | Bot                    | Elo  | +/- | Tier   | Partidos | Won   |
| --- | ---------------------- | ---- | --- | ------ | -------- | ----- |
| 1   | rl-derecho-2-clutch    | 1616 | 6   | high   | 27,300   | 81.4% |
| 2   | rl-maniac2-mem         | 1599 | 6   | high   | 27,300   | 80.0% |
| 3   | rl-partido-nomem       | 1582 | 5   | high   | 27,300   | 78.5% |
| 4   | pimc-cards             | 1562 | 9   | high   | 8,400    | 76.1% |
| 5   | rl-a2c-ft              | 1560 | 5   | high   | 27,300   | 76.5% |
| 6   | odds2-pool-1           | 1510 | 5   | high   | 27,300   | 71.6% |
| 7   | odds-tuned-1           | 1496 | 5   | high   | 27,300   | 70.1% |
| 8   | smart-tuned-1          | 1481 | 5   | high   | 27,300   | 68.6% |
| 9   | rl-derecho-2-clutch~10 | 1455 | 5   | high   | 27,300   | 65.7% |
| 10  | threshold-tuned-1      | 1449 | 5   | medium | 27,300   | 65.1% |
| 11  | scorekeeper            | 1436 | 5   | medium | 27,300   | 63.6% |
| 12  | mirror                 | 1420 | 5   | medium | 27,300   | 61.9% |
| 13  | derecho                | 1372 | 5   | medium | 27,300   | 56.4% |
| 14  | trampero               | 1326 | 5   | medium | 27,300   | 51.2% |
| 15  | sheriff                | 1312 | 5   | medium | 27,300   | 49.5% |
| 16  | rl-derecho-2-clutch~25 | 1306 | 5   | medium | 27,300   | 48.8% |
| 17  | mentiroso              | 1289 | 5   | medium | 27,300   | 46.9% |
| 18  | shover                 | 1256 | 5   | medium | 27,300   | 43.2% |
| 19  | caller                 | 1253 | 5   | medium | 27,300   | 42.9% |
| 20  | calculista             | 1244 | 5   | medium | 27,300   | 41.9% |
| 21  | ahorrativo             | 1230 | 5   | medium | 27,300   | 40.3% |
| 22  | envidioso              | 1177 | 5   | low    | 27,300   | 34.8% |
| 23  | maniac                 | 1158 | 5   | low    | 27,300   | 32.9% |
| 24  | camaleon               | 1155 | 5   | low    | 27,300   | 32.7% |
| 25  | rl-derecho-2-clutch~50 | 1143 | 5   | low    | 27,300   | 31.5% |
| 26  | prolijo                | 1142 | 5   | low    | 27,300   | 31.4% |
| 27  | random                 | 1000 | 6   | low    | 27,300   | 20.0% |
| 28  | cauteloso              | 411  | 17  | low    | 27,300   | 2.8%  |
| 29  | pasivo                 | 336  | 18  | low    | 27,300   | 1.8%  |

## Where Elo misses

Elo's predicted win rate is off by 6.2 points on average over the 406 matchups. The worst:

| Matchup                  | Elo predicts | Played |
| ------------------------ | ------------ | ------ |
| calculista vs envidioso  | 60%          | 14%    |
| odds2-pool-1 vs maniac   | 88%          | 51%    |
| trampero vs caller       | 60%          | 25%    |
| maniac vs prolijo        | 52%          | 20%    |
| derecho vs shover        | 66%          | 35%    |
| derecho vs trampero      | 56%          | 87%    |
| odds2-pool-1 vs trampero | 74%          | 44%    |
| camaleon vs prolijo      | 52%          | 23%    |
