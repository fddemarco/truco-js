# 0043 team-ablation

2026-12-14

## Hypothesis

Of the partner's four parts, the signals (signalling and reading them) are worth the most: turning off signalling or reading costs more than turning off covering a partner's winning card, in both formats

## Command

```
node ablate.ts (pnpm lab team eval <each> --vs partner --units 2000 --seed 43, both formats)
```

## Results

Paired over the pool (team-random, local-tidy, local-envido-lover, local-bluffer, local-sheriff, partner-alone), 2,000 duplicate match pairs per opponent, seed 43.

| Bot             | What's off                        | 2 v 2 vs partner | 3 v 3 vs partner |
| --------------- | --------------------------------- | ---------------- | ---------------- |
| partner-mute    | signalling                        | -1.4% +/- 0.2    | -1.3% +/- 0.2    |
| partner-deaf    | reading partners' signals         | -1.4% +/- 0.2    | -1.3% +/- 0.2    |
| partner-blind   | reading leaked rival signals      | +0.0% +/- 0.0    | +0.0% +/- 0.0    |
| partner-nocover | covering a partner's winning card | -9.4% +/- 0.4    | -12.1% +/- 0.4   |
| partner-alone   | all four                          | -10.6% +/- 0.4   | -12.8% +/- 0.4   |

## Verdict

Verdict: drop

Wrong way round: covering a partner's winning card is worth 9-12% of matches, the signals only 1.3-1.4% (signalling and reading cost the same, as they must: one is useless without the other), and spying on leaked signals is worth nothing against a pool that never signals.
