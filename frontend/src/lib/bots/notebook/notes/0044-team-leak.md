# 0044 team-leak

2026-12-14

## Hypothesis

Signalling pays less as the leak grows: against rivals who read leaked señas (socio), never signalling (socio-mute) beats signalling once the leak q reaches 0.5, and makes no difference against rivals who ignore them (socio-blind)

## Command

```
pnpm lab team eval socio-mute --vs socio --pool socio,socio-blind --units 3000 --seed 45 --players 4|6 --leak 0.15|0.5|1
```

## Results

socio-mute (never signals) minus socio (signals), paired, 3,000 duplicate partido pairs per opponent, seed 45; partners notice a seña with p = 0.8.

| Leak q | Format | vs socio (spies) | vs socio-blind | Pool          |
| ------ | ------ | ---------------- | -------------- | ------------- |
| 0.15   | 2 v 2  | +0.1% +/- 0.5    | +0.1% +/- 0.4  | +0.1% +/- 0.3 |
| 0.15   | 3 v 3  | +0.6% +/- 0.4    | +0.3% +/- 0.3  | +0.4% +/- 0.2 |
| 0.5    | 2 v 2  | +0.9% +/- 0.6    | +0.1% +/- 0.4  | +0.5% +/- 0.4 |
| 0.5    | 3 v 3  | +0.8% +/- 0.6    | +0.1% +/- 0.4  | +0.4% +/- 0.4 |
| 1      | 2 v 2  | +1.4% +/- 0.6    | +0.0% +/- 0.0  | +0.7% +/- 0.3 |
| 1      | 3 v 3  | +1.8% +/- 0.5    | +0.0% +/- 0.0  | +0.9% +/- 0.3 |

## Results

### Why signalling is worth so little here

The socio's reads almost never change its own moves: in 311 decisions where a partner had shown a brava, socio and socio-deaf chose the same move every time. A partner who holds a brava sings the truco themselves at this table's thresholds, so the seña repeats what the canto already says. The señas matter only when answering a rival's canto. Against bluffers that's worth something (socio-mute vs socio over the 2 v 2 pool, seed 43: team-random -3.5%, local-mentiroso -3.3%, local-envidioso -1.3%), and against honest singers (local-prolijo, socio-alone) it's worth exactly 0. The small differences against socio-blind at low leak are the seña draws shifting the random stream (CI covers 0), not information.

## Verdict

Verdict: keep

Yes: with a full leak (q = 1), never signalling beats signalling by 1.4% (2 v 2) and 1.8% (3 v 3) against rivals who read leaked señas, and makes no difference against rivals who don't. At the reglamento's q = 0.15 the cost is within noise. Signalling only pays when answering a bluffer's canto.
