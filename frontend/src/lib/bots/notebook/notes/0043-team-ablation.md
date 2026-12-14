# 0043 team-ablation

2026-12-14

## Hypothesis

Of the socio's four parts, the señas (signalling and reading them) are worth the most: turning off signalling or reading costs more than turning off covering a partner's winning card, in both formats

## Command

```
node ablate.ts (pnpm lab team eval <each> --vs socio --units 2000 --seed 43, both formats)
```

## Results

Paired over the pool (team-random, local-prolijo, local-envidioso, local-mentiroso, local-sheriff, socio-alone), 2,000 duplicate partido pairs per opponent, seed 43.

| Bot           | What's off                        | 2 v 2 vs socio | 3 v 3 vs socio |
| ------------- | --------------------------------- | -------------- | -------------- |
| socio-mute    | signalling                        | -1.4% +/- 0.2  | -1.3% +/- 0.2  |
| socio-deaf    | reading partners' señas           | -1.4% +/- 0.2  | -1.3% +/- 0.2  |
| socio-blind   | reading leaked rival señas        | +0.0% +/- 0.0  | +0.0% +/- 0.0  |
| socio-nocover | covering a partner's winning card | -9.4% +/- 0.4  | -12.1% +/- 0.4 |
| socio-alone   | all four                          | -10.6% +/- 0.4 | -12.8% +/- 0.4 |

## Verdict

Verdict: drop

Wrong way round: covering a partner's winning card is worth 9-12% of partidos, the señas only 1.3-1.4% (signalling and reading cost the same, as they must: one is useless without the other), and spying on leaked señas is worth nothing against a pool that never signals.
