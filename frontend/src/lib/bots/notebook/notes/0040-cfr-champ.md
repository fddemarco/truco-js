# 0040 cfr-champ

2026-12-14

## Hypothesis

MCCFR (600k iterations, 443k info sets visited 30+ times, payoff the change in partido win chance) played where its table has the info set, the champion elsewhere, beats the champion over the pool: an equilibrium of the mano gives up less to strong rivals

## Command

```
pnpm lab eval cfr-champ --vs rl-maniac2-mem --seed 3002 --workers 2 --ladder 1000,4000 --slug cfr-champ --hypothesis 'MCCFR (600k iterations, 443k info sets visited 30+ times, payoff the change in partido win chance) played where its table has the info set, the champion elsewhere, beats the champion over the pool: an equilibrium of the mano gives up less to strong rivals'
```

## Results

**cfr-champ vs rl-maniac2-mem: -21.1% +/- 0.8 (worse)**, partidos won, paired over the pool

1,000 duplicate partido pairs per opponent, seed 3002, target 30, 68.4 s. ms per decision: cfr-champ mean 0.0057, p50 0.0051, p95 0.0078; rl-maniac2-mem mean 0.0046, p50 0.0042, p95 0.0057.

| Opponent         | cfr-champ      | rl-maniac2-mem | Difference     |
| ---------------- | -------------- | -------------- | -------------- |
| champion         | 42.9% +/- 1.8  | 50.0% +/- 0.0  | -7.1% +/- 1.8  |
| pimc-cards       | 43.0% +/- 1.8  | 54.1% +/- 1.7  | -11.2% +/- 2.4 |
| rl-partido-nomem | 44.1% +/- 1.8  | 52.8% +/- 1.2  | -8.8% +/- 2.2  |
| scorekeeper      | 44.4% +/- 1.8  | 73.4% +/- 1.6  | -29.0% +/- 2.4 |
| odds-tuned-1     | 44.4% +/- 1.8  | 66.8% +/- 1.6  | -22.5% +/- 2.3 |
| smart-tuned-1    | 45.0% +/- 1.8  | 68.7% +/- 1.7  | -23.6% +/- 2.4 |
| sheriff          | 45.3% +/- 1.8  | 84.7% +/- 1.4  | -39.5% +/- 2.3 |
| odds2-pool-1     | 47.6% +/- 1.8  | 62.3% +/- 1.5  | -14.6% +/- 2.3 |
| mirror           | 49.6% +/- 1.9  | 79.1% +/- 1.6  | -29.5% +/- 2.4 |
| ahorrativo       | 54.1% +/- 1.9  | 93.8% +/- 1.0  | -39.7% +/- 2.1 |
| caller           | 54.2% +/- 1.9  | 87.3% +/- 1.4  | -33.1% +/- 2.3 |
| prolijo          | 59.7% +/- 1.9  | 95.0% +/- 0.9  | -35.4% +/- 2.1 |
| mentiroso        | 62.7% +/- 1.9  | 81.1% +/- 1.5  | -18.4% +/- 2.3 |
| envidioso        | 69.8% +/- 1.8  | 94.5% +/- 1.0  | -24.7% +/- 1.9 |
| maniac           | 77.3% +/- 1.7  | 90.8% +/- 1.2  | -13.6% +/- 2.0 |
| random           | 88.3% +/- 1.4  | 96.2% +/- 0.8  | -7.8% +/- 1.6  |
| cauteloso        | 100.0% +/- 0.0 | 100.0% +/- 0.0 | 0.0% +/- 0.0   |
| pool             | 57.2% +/- 0.6  | 78.3% +/- 0.6  | -21.1% +/- 0.8 |

## Results

### Answers only (seed 3003)

`pnpm lab eval cfr-answers --vs rl-maniac2-mem --seed 3003 --ladder 1000,4000`: the table only where no card can be played (answering a canto), the champion elsewhere: **-15.6% +/- 0.7** over the pool, 30.9% head to head against the champion.

### Why

The table isn't converged. 600k iterations (13.6 min, one core) reach 1.68M info sets; the 443k visited 30+ times hold average strategies that are still close to uniform where hands are rare, e.g. `AAA0|11m|` (three bravas, first to act) plays about uniformly (17-20% on each card, 5-16% on each envido canto, 7% truco), and near-uniform play in truco goes to the mazo and calls falta envido on bad hands. The abstraction also loses what card play needs: a rival card waiting on the table is only a rank class, so "can I beat it" is aliased.

Reproduce: `pnpm lab cfr --iterations 600000 --min-visits 30` (seed 1, deterministic; cfr.json is 13.7 MB and not committed, the repo keeps an empty table).

Next, if retried: a much coarser abstraction for the cantos only (hand strength from the random-play tables in ~8 buckets instead of rank classes, no card play), or Deep CFR / ReBeL-style value nets instead of a table; both cost more than this session's budget.

## Verdict

Verdict: iterate

Tabular MCCFR at 600k iterations is unconverged in a 1.7M info set abstraction: -21.1% over the pool with the champion as fallback, -15.6% using it only for answers. Longer runs and coarser abstractions weren't tried.
