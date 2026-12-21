# 0089 hunter-replay

2026-12-21

## Hypothesis

Exploitability of note 0087's rl-replay-2-clutch: a hunter with note 0071's settings (seed 29) wins no more against it than the 66.6% it won against the champion.

## Command

```
pnpm lab rl --iterations 15 --eval-every 5 --updates 30 --batch 400 --partidos 1 --memory 1 --init rl-replay-2-clutch --lr 0.003 --self 0 --league 0 --pool rl-replay-2-clutch --eval-pool rl-replay-2-clutch --gate smart-tuned-1 --seed 29 --workers 2 --slug hunter-replay --hypothesis 'Exploitability of note 0087'\''s rl-replay-2-clutch: a hunter with note 0071'\''s settings (seed 29) wins no more against it than the 66.6% it won against the champion.'
```

## Results

Gate: smart-tuned-1; eval: 2,000 duplicate partido pairs per opponent, seed 7, over rl-replay-2-clutch.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 5         | 763,724       | 0.161       | 0.20    | 65.6%             | +44.9% +/- 1.7   | yes (league 1) |
| 10        | 1,496,160     | 0.212       | 0.21    | 71.2%             | +50.4% +/- 1.7   | yes (league 2) |
| 15        | 2,265,697     | 0.244       | 0.25    | 75.0%             | +54.3% +/- 1.7   | yes (league 3) |

## Verdict

Verdict: drop

Refuted: the hunter wins 75.0% against rl-replay-2-clutch, 66.6% against the champion with the same settings (note 0071). Not promoted.
