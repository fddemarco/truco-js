# 0094 hunter-faltero-30

2026-12-21

## Hypothesis

Exploitability of rl-faltero at round 10 with clutch: a hunter with note 0071's settings (seed 30) wins less against it than hunter-versus does against the champion (95.9%, note 0090).

## Command

```
pnpm lab rl --iterations 15 --eval-every 5 --updates 30 --batch 400 --partidos 1 --memory 1 --init rl-faltero-10-clutch --lr 0.003 --self 0 --league 0 --pool rl-faltero-10-clutch --eval-pool rl-faltero-10-clutch --gate smart-tuned-1 --seed 30 --workers 1 --slug hunter-faltero-30 --hypothesis 'Exploitability of rl-faltero at round 10 with clutch: a hunter with note 0071'\''s settings (seed 30) wins less against it than hunter-versus does against the champion (95.9%, note 0090).'
```

## Results

Gate: smart-tuned-1; eval: 2,000 duplicate partido pairs per opponent, seed 7, over rl-faltero-10-clutch.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 5         | 746,109       | 0.160       | 0.21    | 63.7%             | +34.1% +/- 1.7   | yes (league 1) |
| 10        | 1,475,649     | 0.241       | 0.25    | 71.8%             | +42.1% +/- 1.8   | yes (league 2) |
| 15        | 2,169,687     | 0.315       | 0.26    | 78.3%             | +48.6% +/- 1.7   | yes (league 3) |

## Verdict

Verdict: keep

Confirmed: 73.7% at round 15, against 95.9% for hunter-versus against the champion. This hunter wins 74% against the round 15 version (1,000 partidos), which it wasn't trained against.
