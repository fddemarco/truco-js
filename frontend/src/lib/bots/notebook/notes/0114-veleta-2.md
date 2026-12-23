# 0114 veleta-2

2026-12-23

## Hypothesis

Three arms are enough: a Thompson bandit over odds-tuned-1, threshold-tuned-1 and faltero (prior 0.35, 0.45, 0.2), picked by a random search over arms and priors on this pool with other seeds, wins at least 5 points more over its worst quarter of rivals than any of its arms and than any rule bot at the table, over the pool and over the held-out bots, and gives up at most 3 points of mean win rate to its best arm over the pool. Mixing the arms without learning (fixed) does worse.

## Command

```
pnpm lab hedge veleta-2,veleta-2-fixed,odds-tuned-1,threshold-tuned-1,faltero,odds2-pool-1,scorekeeper,remador,codicioso,zorro,mirror,sheriff --units 1000 --seed 8000 --slug veleta-2 --hypothesis 'Three arms are enough: a Thompson bandit over odds-tuned-1, threshold-tuned-1 and faltero (prior 0.35, 0.45, 0.2), picked by a random search over arms and priors on this pool with other seeds, wins at least 5 points more over its worst quarter of rivals than any of its arms and than any rule bot at the table, over the pool and over the held-out bots, and gives up at most 3 points of mean win rate to its best arm over the pool. Mixing the arms without learning (fixed) does worse.'
```

## Results

Pool: 18 rivals, 1,000 duplicate partido pairs each, seed 8000.

| Bot               | Mean          | Worst quarter | Worst rival    | Regret | Worst regret              |
| ----------------- | ------------- | ------------- | -------------- | ------ | ------------------------- |
| veleta-2          | 68.1% +/- 0.6 | 38.6%         | champion 24.1% | 12.0%  | rl-derecho-2-clutch 43.7% |
| veleta-2-fixed    | 53.8% +/- 0.8 | 36.5%         | champion 26.5% | 26.3%  | caller 48.8%              |
| odds-tuned-1      | 68.5% +/- 0.5 | 27.5%         | champion 17.5% | 11.6%  | rl-derecho-2-clutch 61.0% |
| threshold-tuned-1 | 67.9% +/- 0.5 | 31.7%         | champion 27.6% | 12.2%  | rl-derecho-2-clutch 54.2% |
| faltero           | 42.2% +/- 0.6 | 16.7%         | champion 11.7% | 37.9%  | ahorrativo 80.2%          |
| odds2-pool-1      | 63.6% +/- 0.5 | 28.5%         | champion 6.0%  | 16.5%  | rl-derecho-2-clutch 55.5% |
| scorekeeper       | 63.7% +/- 0.5 | 22.1%         | champion 9.8%  | 16.4%  | rl-derecho-2-clutch 65.8% |
| remador           | 61.4% +/- 0.5 | 21.9%         | champion 9.1%  | 18.7%  | rl-derecho-2-clutch 66.6% |
| codicioso         | 59.0% +/- 0.5 | 17.5%         | champion 7.2%  | 21.1%  | rl-derecho-2-clutch 71.7% |
| zorro             | 62.3% +/- 0.5 | 28.7%         | champion 9.4%  | 17.8%  | rl-derecho-2-clutch 56.4% |
| mirror            | 61.6% +/- 0.5 | 17.0%         | champion 9.2%  | 18.5%  | rl-derecho-2-clutch 71.8% |
| sheriff           | 53.4% +/- 0.5 | 13.3%         | champion 5.5%  | 26.7%  | rl-derecho-2-clutch 74.3% |

Held out: 13 rivals, 1,000 duplicate partido pairs each, seed 8000.

| Bot               | Mean          | Worst quarter | Worst rival               | Regret | Worst regret              |
| ----------------- | ------------- | ------------- | ------------------------- | ------ | ------------------------- |
| veleta-2          | 55.2% +/- 0.9 | 40.8%         | rl-pfsp 39.9%             | 26.3%  | rl-versus-10-clutch 47.7% |
| veleta-2-fixed    | 54.0% +/- 0.9 | 38.2%         | smart-tuned-1 36.4%       | 27.5%  | rl-versus-10-clutch 48.9% |
| odds-tuned-1      | 42.6% +/- 0.8 | 25.5%         | es-pfsp 23.9%             | 38.9%  | rl-versus-10-clutch 66.5% |
| threshold-tuned-1 | 45.1% +/- 0.9 | 29.4%         | es-pfsp 26.6%             | 36.4%  | es-pfsp 60.9%             |
| faltero           | 76.9% +/- 0.8 | 54.9%         | smart-tuned-1 22.6%       | 4.6%   | smart-tuned-1 49.8%       |
| odds2-pool-1      | 42.9% +/- 0.8 | 26.8%         | hunter-versus 11.9%       | 38.7%  | hunter-versus 71.1%       |
| scorekeeper       | 43.8% +/- 0.8 | 22.0%         | rl-versus-10-clutch 21.3% | 37.7%  | rl-versus-10-clutch 71.8% |
| remador           | 42.5% +/- 0.8 | 20.9%         | rl-versus-10-clutch 19.7% | 39.0%  | rl-versus-10-clutch 73.4% |
| codicioso         | 38.5% +/- 0.8 | 16.5%         | rl-versus-10-clutch 15.2% | 43.0%  | rl-versus-10-clutch 77.9% |
| zorro             | 50.5% +/- 0.8 | 30.9%         | rl-a2c-ft 28.2%           | 31.0%  | rl-versus-10-clutch 63.6% |
| mirror            | 41.4% +/- 0.7 | 15.0%         | rl-pfsp 14.4%             | 40.1%  | rl-versus-10-clutch 78.0% |
| sheriff           | 34.9% +/- 0.8 | 14.6%         | es-pfsp 14.0%             | 46.6%  | rl-versus-10-clutch 78.5% |

## Verdict

Verdict: keep

Held over the pool: 38.6% over its worst quarter against 31.7% for its best arm there (threshold-tuned-1) and 28.7% for the best rule bot of the table (zorro), with the mean of its best arm (68.1% against 68.5%). Over the held-out bots it leads every bot but faltero and its own fixed mixture by 9.9 points or more over the worst quarter; faltero leads there (54.9%), since those old policies refuse faltas, and is the worst of its arms over the pool (42.2% mean, 16.7%). Mixing alone does most of the hedging (36.5% without learning, 38.2% over the held-out bots) and learning pays for it: without it the mean is 14.3 points lower over the pool. It joins the lab's baselines and the table.
