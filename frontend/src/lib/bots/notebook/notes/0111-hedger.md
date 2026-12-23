# 0111 hedger

2026-12-23

## Hypothesis

A Thompson bandit that picks one of four rule bots every mano (odds-tuned-1, odds2-pool-1, threshold-tuned-1, faltero) wins as much on average as its best arm and at least 5 points more over its worst quarter of rivals, over the pool and over the held-out bots. The same arms mixed without learning (fixed) and Exp3 do worse on both. Its arms and settings were picked on this pool with other seeds.

## Command

```
pnpm lab hedge hedger,hedger-exp3,hedger-fixed,odds-tuned-1,odds2-pool-1,threshold-tuned-1,faltero --slug hedger --hypothesis 'A Thompson bandit that picks one of four rule bots every mano (odds-tuned-1, odds2-pool-1, threshold-tuned-1, faltero) wins as much on average as its best arm and at least 5 points more over its worst quarter of rivals, over the pool and over the held-out bots. The same arms mixed without learning (fixed) and Exp3 do worse on both. Its arms and settings were picked on this pool with other seeds.'
```

## Results

Pool: 24 rivals, 500 duplicate partido pairs each, seed 7000.

| Bot               | Mean          | Worst quarter | Worst rival    | Regret | Worst regret              |
| ----------------- | ------------- | ------------- | -------------- | ------ | ------------------------- |
| hedger            | 65.1% +/- 0.8 | 39.7%         | champion 17.3% | 12.1%  | rl-derecho-2-clutch 43.5% |
| hedger-exp3       | 56.4% +/- 1.1 | 36.0%         | champion 17.3% | 20.8%  | caller 32.2%              |
| hedger-fixed      | 53.9% +/- 1.2 | 37.0%         | champion 20.7% | 23.3%  | rl-derecho-2-clutch 45.2% |
| odds-tuned-1      | 67.2% +/- 0.7 | 33.4%         | champion 18.2% | 10.0%  | rl-derecho-2-clutch 58.5% |
| odds2-pool-1      | 65.8% +/- 0.7 | 32.1%         | champion 6.6%  | 11.4%  | rl-derecho-2-clutch 51.7% |
| threshold-tuned-1 | 62.4% +/- 0.8 | 32.7%         | champion 27.6% | 14.8%  | rl-derecho-2-clutch 52.3% |
| faltero           | 36.5% +/- 1.1 | 17.2%         | champion 12.4% | 40.7%  | ahorrativo 78.8%          |

Held out: 13 rivals, 500 duplicate partido pairs each, seed 7000.

| Bot               | Mean          | Worst quarter | Worst rival         | Regret | Worst regret              |
| ----------------- | ------------- | ------------- | ------------------- | ------ | ------------------------- |
| hedger            | 55.6% +/- 1.1 | 42.5%         | rl-pfsp 41.7%       | 24.3%  | rl-versus-10-clutch 44.5% |
| hedger-exp3       | 62.2% +/- 1.2 | 48.4%         | smart-tuned-1 44.9% | 17.7%  | rl-versus-10-clutch 33.1% |
| hedger-fixed      | 52.9% +/- 1.3 | 39.4%         | es-pfsp 38.8%       | 27.0%  | rl-versus-10-clutch 50.3% |
| odds-tuned-1      | 44.4% +/- 1.1 | 27.3%         | es-pfsp 25.8%       | 35.5%  | rl-versus-10-clutch 64.1% |
| odds2-pool-1      | 43.6% +/- 1.0 | 27.7%         | hunter-versus 13.9% | 36.3%  | hunter-versus 68.0%       |
| threshold-tuned-1 | 45.5% +/- 1.2 | 30.0%         | es-pfsp 26.5%       | 34.3%  | es-pfsp 59.7%             |
| faltero           | 75.4% +/- 1.2 | 53.5%         | smart-tuned-1 23.8% | 4.5%   | smart-tuned-1 47.1%       |

## Verdict

Verdict: drop

Half held. Over its worst quarter of rivals hedger wins 6.3 points more than its best arm (39.7% against 33.4%), and 11.2 points more on average against the held-out bots, but it gives up 2.1 points of mean over the pool. Mixing without learning gives up 13.3 points of mean and Exp3 10.8; over the held-out bots Exp3 does best of the three, because it plays faltero more and those rivals refuse faltas. Dropped for the table because it plays too much like odds2-pool-1, one of its arms (note 0113). A version with one bandit for the envido and another for the truco was tried on the way and hedged worse than this one with the same arms (33% to 41% over the worst quarter against 41.5%, one run each on another seed, code not kept).
