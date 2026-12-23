# 0112 veleta

2026-12-23

## Hypothesis

A Thompson bandit over rule bots the table doesn't offer (smart-tuned-1, threshold-tuned-1, derecho, faltero) wins as much on average as its best arm and at least 5 points more over its worst quarter of rivals, over the pool and over the held-out bots. It also hedges better than odds2-pool-1 and zorro, the strongest rule bots at the table. Its arms and settings were picked on this pool with other seeds.

## Command

```
pnpm lab hedge veleta,veleta-fixed,smart-tuned-1,threshold-tuned-1,derecho,faltero,odds2-pool-1,zorro --slug veleta --hypothesis 'A Thompson bandit over rule bots the table doesn'\''t offer (smart-tuned-1, threshold-tuned-1, derecho, faltero) wins as much on average as its best arm and at least 5 points more over its worst quarter of rivals, over the pool and over the held-out bots. It also hedges better than odds2-pool-1 and zorro, the strongest rule bots at the table. Its arms and settings were picked on this pool with other seeds.'
```

## Results

Pool: 22 rivals, 500 duplicate partido pairs each, seed 7000.

| Bot               | Mean          | Worst quarter | Worst rival    | Regret | Worst regret              |
| ----------------- | ------------- | ------------- | -------------- | ------ | ------------------------- |
| veleta            | 65.1% +/- 0.7 | 36.7%         | champion 23.6% | 13.8%  | rl-derecho-2-clutch 47.9% |
| veleta-fixed      | 53.2% +/- 1.2 | 35.7%         | champion 24.6% | 25.7%  | rl-derecho-2-clutch 47.7% |
| smart-tuned-1     | 66.4% +/- 0.7 | 31.7%         | champion 21.6% | 12.4%  | rl-derecho-2-clutch 59.8% |
| threshold-tuned-1 | 62.7% +/- 0.8 | 33.8%         | champion 27.6% | 16.1%  | rl-derecho-2-clutch 52.3% |
| derecho           | 55.4% +/- 0.7 | 20.5%         | champion 5.0%  | 23.4%  | rl-derecho-2-clutch 66.6% |
| faltero           | 37.9% +/- 1.1 | 17.2%         | champion 12.4% | 40.9%  | ahorrativo 79.4%          |
| odds2-pool-1      | 66.6% +/- 0.7 | 32.1%         | champion 6.6%  | 12.2%  | rl-derecho-2-clutch 51.7% |
| zorro             | 59.5% +/- 0.6 | 31.1%         | champion 10.7% | 19.3%  | rl-derecho-2-clutch 55.0% |

Held out: 12 rivals, 500 duplicate partido pairs each, seed 7000.

| Bot               | Mean          | Worst quarter | Worst rival               | Regret | Worst regret              |
| ----------------- | ------------- | ------------- | ------------------------- | ------ | ------------------------- |
| veleta            | 51.8% +/- 1.2 | 32.9%         | rl-league 30.4%           | 30.0%  | es-pfsp 53.2%             |
| veleta-fixed      | 51.1% +/- 1.4 | 32.3%         | rl-league 30.1%           | 30.7%  | rl-versus-10-clutch 55.5% |
| smart-tuned-1     | 39.8% +/- 1.2 | 19.6%         | es-pfsp 17.9%             | 42.0%  | rl-versus-10-clutch 69.5% |
| threshold-tuned-1 | 46.7% +/- 1.2 | 29.6%         | es-pfsp 26.5%             | 35.0%  | es-pfsp 59.7%             |
| derecho           | 46.3% +/- 1.1 | 22.4%         | rl-versus-10-clutch 18.5% | 35.5%  | rl-versus-10-clutch 73.5% |
| faltero           | 79.7% +/- 1.3 | 63.4%         | hunter-improve-1 59.9%    | 2.1%   | hunter-improve-1 25.0%    |
| odds2-pool-1      | 41.3% +/- 1.1 | 25.8%         | hunter-versus 13.9%       | 40.5%  | hunter-versus 68.0%       |
| zorro             | 51.0% +/- 1.2 | 31.3%         | rl-a2c-ft 29.3%           | 30.8%  | rl-versus-10-clutch 61.5% |

## Verdict

Verdict: iterate

Mostly held over the pool: 36.7% over its worst quarter against 31.7% for smart-tuned-1, its best arm, but only 2.9 points over threshold-tuned-1 (33.8%), and 1.3 points less mean than smart-tuned-1. Over the held-out bots it is 12 points ahead of smart-tuned-1 on average, and far behind faltero, the best answer to those old policies. Follow-up: search the arms and priors for the worst quarter (note 0114).
