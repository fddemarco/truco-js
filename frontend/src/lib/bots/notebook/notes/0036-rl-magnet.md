# 0036 rl-magnet

2026-12-14

## Hypothesis

From the poker research: a KL penalty toward the policy's own moving average (magnetic mirror descent, weight 0.5) on top of prioritized opponents keeps most of note 0026's pool gain and leaves a policy a fresh hunter exploits less than rl-pfsp (84%).

## Command

```
pnpm lab rl --iterations 12 --updates 30 --batch 400 --partidos 1 --memory 1 --pfsp 2 --magnet 0.5 --init rl-maniac2-mem --lr 0.002 --ema 0.98 --self 0.2 --league 0.2 --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror --eval-pool odds2-pool-1,odds-tuned-1,smart-tuned-1,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror --gate rl-maniac2-mem --seed 36 --slug rl-magnet --hypothesis 'From the poker research: a KL penalty toward the policy'\''s own moving average (magnetic mirror descent, weight 0.5) on top of prioritized opponents keeps most of note 0026'\''s pool gain and leaves a policy a fresh hunter exploits less than rl-pfsp (84%).'
```

## Results

Gate: rl-maniac2-mem; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, caller, sheriff, mentiroso, envidioso, prolijo, maniac, scorekeeper, mirror.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot        |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | --------------- |
| 1         | 129,239       | 0.246       | 0.26    | 81.3%             | +0.0% +/- 0.1    | yes (league 1)  |
| 2         | 266,827       | 0.186       | 0.27    | 81.3%             | +0.1% +/- 0.1    | yes (league 2)  |
| 3         | 404,330       | 0.195       | 0.27    | 81.3%             | +0.1% +/- 0.1    | no              |
| 4         | 541,905       | 0.179       | 0.27    | 81.3%             | +0.1% +/- 0.1    | yes (league 3)  |
| 5         | 678,893       | 0.172       | 0.27    | 81.4%             | +0.1% +/- 0.2    | yes (league 4)  |
| 6         | 816,672       | 0.167       | 0.27    | 81.4%             | +0.2% +/- 0.2    | yes (league 5)  |
| 7         | 955,432       | 0.188       | 0.27    | 81.5%             | +0.2% +/- 0.2    | yes (league 6)  |
| 8         | 1,093,167     | 0.176       | 0.27    | 81.5%             | +0.3% +/- 0.2    | yes (league 7)  |
| 9         | 1,230,935     | 0.201       | 0.27    | 81.6%             | +0.3% +/- 0.2    | yes (league 8)  |
| 10        | 1,369,666     | 0.186       | 0.27    | 81.6%             | +0.4% +/- 0.2    | yes (league 9)  |
| 11        | 1,509,083     | 0.188       | 0.28    | 81.6%             | +0.4% +/- 0.2    | yes (league 10) |
| 12        | 1,647,743     | 0.177       | 0.28    | 81.6%             | +0.4% +/- 0.2    | no              |

## Verdict

Verdict: keep

Magnet 0.5 keeps a +0.4% gain at the gate and the hunter in note 0037 gets 67.3% against it, the champion's level and far under rl-pfsp's 84%: the KL term removes the exploitability that pfsp alone caused.
