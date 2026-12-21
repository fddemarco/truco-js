# 0080 hunter-credit-half

2026-12-21

## Hypothesis

Exploitability of note 0079's rl-credit-half-clutch: a hunter with note 0071's settings (seed 29, a check every 5 iterations) wins no more against it than the 66.6% it won against the champion.

## Command

```
pnpm lab rl --iterations 15 --eval-every 5 --updates 30 --batch 400 --partidos 1 --memory 1 --init rl-credit-half-clutch --lr 0.003 --self 0 --league 0 --pool rl-credit-half-clutch --eval-pool rl-credit-half-clutch --gate smart-tuned-1 --seed 29 --workers 1 --slug hunter-credit-half --hypothesis 'Exploitability of note 0079'\''s rl-credit-half-clutch: a hunter with note 0071'\''s settings (seed 29, a check every 5 iterations) wins no more against it than the 66.6% it won against the champion.'
```

## Results

Gate: smart-tuned-1; eval: 2,000 duplicate partido pairs per opponent, seed 7, over rl-credit-half-clutch.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 5         | 798,522       | 0.155       | 0.28    | 68.2%             | +47.0% +/- 1.7   | yes (league 1) |
| 10        | 1,604,425     | 0.188       | 0.29    | 69.1%             | +47.9% +/- 1.7   | yes (league 2) |
| 15        | 2,399,405     | 0.207       | 0.28    | 71.3%             | +50.1% +/- 1.7   | yes (league 3) |

## Verdict

Verdict: drop

Refuted: the hunter wins 71.3% against rl-credit-half-clutch, 66.6% against the champion with the same settings (note 0071). Not promoted.
