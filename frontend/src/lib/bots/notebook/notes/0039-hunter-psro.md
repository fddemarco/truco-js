# 0039 hunter-psro

2026-12-14

## Hypothesis

A hunter trained against rl-psro (Nash-weighted sampling + magnet, note 0038) wins under 67% against it, the champion's exploitability (note 0029)

## Command

```
pnpm lab rl --partidos 1 --memory 1 --init rl-psro --self 0 --league 0 --pool rl-psro --eval-pool rl-psro --gate smart-tuned-1 --iterations 15 --workers 2 --slug hunter-psro --hypothesis 'A hunter trained against rl-psro (Nash-weighted sampling + magnet, note 0038) wins under 67% against it, the champion'\''s exploitability (note 0029)'
```

## Results

Stopped after 8 of 15 iterations: the answer was already clear.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 1         | 2,806,131     | 0.021       | 0.32    | 61.2%             | +29.2% +/- 1.6   | yes (league 1) |
| 2         | 5,391,501     | 0.098       | 0.34    | 66.3%             | +34.3% +/- 1.7   | yes (league 2) |
| 3         | 7,913,691     | 0.129       | 0.35    | 67.5%             | +35.5% +/- 1.7   | yes (league 3) |
| 4         | 10,411,227    | 0.144       | 0.35    | 67.2%             | +35.1% +/- 1.7   | no             |
| 5         | 12,887,475    | 0.156       | 0.36    | 68.5%             | +36.5% +/- 1.7   | yes (league 4) |
| 6         | 15,343,676    | 0.181       | 0.37    | 71.0%             | +39.0% +/- 1.7   | yes (league 5) |
| 7         | 17,619,263    | 0.299       | 0.38    | 83.5%             | +51.4% +/- 1.7   | yes (league 6) |
| 8         | 19,783,681    | 0.402       | 0.35    | 84.9%             | +52.9% +/- 1.7   | yes (league 7) |

## Verdict

Verdict: drop

Hunter wins 84.9% against rl-psro after 8 iterations, as much as against rl-pfsp: Nash-weighted sampling over a small population put 45% on one exploiter and overfit to beating it.
