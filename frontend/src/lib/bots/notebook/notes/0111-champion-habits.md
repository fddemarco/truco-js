# 0111 champion-habits

2026-12-23

## Hypothesis

Each habit of deep-32-long found by reading 3,000 partidos on another seed is worth partidos: switched off alone on fresh deals, it wins fewer against the table's bots.

## Command

```
pnpm lab habits --units 2000 --partidos 600 --seed 9000 --slug champion-habits --hypothesis 'Each habit of deep-32-long found by reading 3,000 partidos on another seed is worth partidos: switched off alone on fresh deals, it wins fewer against the table'\''s bots.'
```

## Results

deep-32-long wins 93.3% against the table's bots and 87% against the stronger ones. Partidos of a hundred it loses with a habit switched off, 2,000 duplicate partido pairs per rival:

| Without     | Table's bots | Stronger bots |
| ----------- | ------------ | ------------- |
| bluff       | 4.4 +/- 0.3  | 8.2 +/- 0.4   |
| pay         | 3.5 +/- 0.3  | 3.6 +/- 0.2   |
| leadLow     | 3.2 +/- 0.3  | 5.3 +/- 0.3   |
| fold        | 3.0 +/- 0.3  | -1.2 +/- 0.2  |
| leadHigh    | 2.5 +/- 0.3  | 3.2 +/- 0.3   |
| memory      | 2.1 +/- 0.3  | 2.0 +/- 0.3   |
| envidoFirst | 2.0 +/- 0.2  | -0.9 +/- 0.2  |
| lastBluff   | 1.9 +/- 0.2  | 3.3 +/- 0.3   |
| secondLow   | 1.5 +/- 0.2  | 2.6 +/- 0.2   |
| secondHigh  | 1.4 +/- 0.2  | 0.6 +/- 0.2   |
| tie         | 0.7 +/- 0.2  | 0.7 +/- 0.1   |
| real        | 0.5 +/- 0.2  | -1.2 +/- 0.2  |
| mazo        | 0.5 +/- 0.2  | 0.9 +/- 0.2   |
| wait        | 0.3 +/- 0.2  | 1.1 +/- 0.2   |
| hide        | 0.3 +/- 0.1  | 0.4 +/- 0.1   |

How often it makes the move, over 6,000 partidos against the table's bots (`RATES` in lab/habits.ts):

| Situation       | Does it       |
| --------------- | ------------- |
| hidesBrava      | 94% of 11,118 |
| leadsOnlyCard   | 91% of 6,062  |
| leadsMiddle     | 93% of 2,471  |
| cheapestWinner  | 98% of 26,575 |
| tiesWithBrava   | 92% of 1,733  |
| baits           | 93% of 3,179  |
| singsTwoGood    | 87% of 3,466  |
| foldsWeak       | 95% of 3,030  |
| realAsPie       | 87% of 3,596  |
| waitsAsMano     | 55% of 2,857  |
| envidoFirstLow  | 48% of 4,624  |
| envidoFirstHigh | 97% of 4,723  |
| lastBluff       | 95% of 3,624  |

By rival: how often it bluffs a lost last ronda, how often that rival refuses there, and how often it accepts a first-ronda truco with one good card:

| Rival        | Bluffs      | Refuses     | Accepts      |
| ------------ | ----------- | ----------- | ------------ |
| odds2-pool-1 | 100% of 86  | 17% of 86   | 38% of 1,080 |
| scorekeeper  | 93% of 567  | 54% of 526  | 40% of 1,035 |
| remador      | 90% of 653  | 62% of 590  | 42% of 887   |
| codicioso    | 99% of 521  | 64% of 515  | 43% of 1,041 |
| zorro        | 98% of 409  | 63% of 400  | 41% of 695   |
| mirror       | 92% of 342  | 61% of 316  | 40% of 1,293 |
| sheriff      | 98% of 766  | 100% of 748 | 51% of 808   |
| mentiroso    | 88% of 75   | 100% of 66  | 75% of 1,855 |
| maniac       | 0% of 0     | 0% of 0     | 82% of 1,418 |
| envidioso    | 100% of 205 | 100% of 205 | 52% of 493   |

## Verdict

Verdict: keep

Every habit wins partidos against the table's bots. Against the stronger bots three cost it: refusing weak trucos (-1.2), envido as an answer to truco (-0.9) and real envido for envido (-1.2). It also bluffs a lost last ronda against odds2-pool-1, which refuses 17% (below the 1/3 it takes).
