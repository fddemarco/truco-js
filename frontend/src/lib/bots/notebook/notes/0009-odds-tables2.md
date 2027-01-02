# 0009 odds-tables2

2026-12-14

## Hypothesis

Win chances that read the rival's calls (tables2, self-play of odds-tuned-1) beat the calls-blind tables by at least 1% of matches over the pool, with odds-tuned-1's params.

## Command

```
pnpm lab eval odds-tables2 --vs odds-tuned-1 --pool caller,sheriff,bluffer,envido-lover,tidy,odds-tuned-1 --slug odds-tables2 --hypothesis 'Win chances that read the rival'\''s calls (tables2, self-play of odds-tuned-1) beat the calls-blind tables by at least 1% of matches over the pool, with odds-tuned-1'\''s params.'
```

## Results

**odds-tables2 vs odds-tuned-1: -12.0% +/- 0.9 (worse)**, matches won, paired over the pool

2,000 duplicate match pairs per opponent, seed 1, target 30, 1.0 s. ms per decision: odds-tables2 mean 0.0020, p50 0.0010, p95 0.0025; odds-tuned-1 mean 0.0008, p50 0.0006, p95 0.0012.

| Opponent     | odds-tables2  | odds-tuned-1  | Difference     |
| ------------ | ------------- | ------------- | -------------- |
| caller       | 64.6% +/- 1.4 | 83.1% +/- 1.1 | -18.5% +/- 1.6 |
| sheriff      | 64.7% +/- 1.4 | 80.4% +/- 1.1 | -15.7% +/- 1.5 |
| tidy         | 75.3% +/- 1.3 | 97.1% +/- 0.5 | -21.8% +/- 1.3 |
| bluffer      | 82.7% +/- 1.1 | 86.3% +/- 1.0 | -3.6% +/- 1.1  |
| envido lover | 92.5% +/- 0.8 | 92.9% +/- 0.8 | -0.4% +/- 0.9  |
| pool         | 75.9% +/- 0.8 | 88.0% +/- 0.6 | -12.0% +/- 0.9 |

## Diagnosis

Mean v2 minus v1 chance over shared keys, by the rival's signal: truco t0 +0.05, t1 (rival sang truco) -0.08, t2 (retruco) -0.24, t3 (vale cuatro) -0.33; envido eF (rival sang falta) -0.39, e- (rival stayed silent) +0.20. The signals carry the information expected, but v2 measures chances on a different scale (showdown from the current state, against a rival who sings), so odds-tuned-1's bars no longer fit: the bot folds too much against callers (caller -18.5%, tidy -21.8%). Next: tune the odds space with tables 2 (note 0010).

## Verdict

Verdict: iterate

Refuted with odds-tuned-1's bars: -12.0% +/- 0.9 of matches over the pool. The v2 chances shift as expected with the rival's calls (retruco -0.24, falta envido -0.39), but the bars tuned for v1 fold too much. Tune the bars on v2 (note 0010).
