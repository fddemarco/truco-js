# 0037 hunter-magnet

2026-12-14

## Hypothesis

Exploitability of note 0036's rl-magnet: a fresh hunter (same settings as notes 0033, 0034) wins less than the 84% it got against rl-pfsp.

## Command

```
pnpm lab rl --iterations 15 --updates 30 --batch 400 --partidos 1 --memory 1 --init rl-magnet --lr 0.003 --self 0 --league 0 --pool rl-magnet --eval-pool rl-magnet --gate smart-tuned-1 --seed 33 --workers 2 --slug hunter-magnet --hypothesis 'Exploitability of note 0036'\''s rl-magnet: a fresh hunter (same settings as notes 0033, 0034) wins less than the 84% it got against rl-pfsp.'
```

## Results

Gate: smart-tuned-1; eval: 2,000 duplicate partido pairs per opponent, seed 7, over rl-magnet.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 1         | 171,247       | -0.009      | 0.28    | 56.8%             | +27.1% +/- 1.6   | yes (league 1) |
| 2         | 338,320       | 0.005       | 0.30    | 58.3%             | +28.5% +/- 1.7   | yes (league 2) |
| 3         | 505,941       | 0.038       | 0.29    | 60.5%             | +30.7% +/- 1.6   | yes (league 3) |
| 4         | 671,125       | 0.078       | 0.30    | 60.9%             | +31.1% +/- 1.7   | yes (league 4) |
| 5         | 836,373       | 0.077       | 0.30    | 63.9%             | +34.1% +/- 1.7   | yes (league 5) |
| 6         | 1,000,167     | 0.079       | 0.31    | 61.9%             | +32.1% +/- 1.7   | no             |
| 7         | 1,162,133     | 0.087       | 0.32    | 65.7%             | +36.0% +/- 1.7   | yes (league 6) |
| 8         | 1,325,271     | 0.099       | 0.34    | 65.0%             | +35.2% +/- 1.7   | no             |
| 9         | 1,492,001     | 0.120       | 0.33    | 66.3%             | +36.6% +/- 1.7   | yes (league 7) |
| 10        | 1,657,316     | 0.105       | 0.33    | 67.3%             | +37.6% +/- 1.8   | yes (league 8) |
| 11        | 1,825,264     | 0.122       | 0.31    | 66.4%             | +36.6% +/- 1.7   | no             |
| 12        | 1,987,742     | 0.121       | 0.33    | 67.2%             | +37.5% +/- 1.7   | no             |
| 13        | 2,152,996     | 0.103       | 0.33    | 66.8%             | +37.1% +/- 1.7   | no             |
| 14        | 2,313,973     | 0.112       | 0.33    | 65.5%             | +35.8% +/- 1.7   | no             |
| 15        | 2,478,130     | 0.133       | 0.32    | 67.3%             | +37.5% +/- 1.7   | no             |

## Verdict

Verdict: keep

Hunter wins 67.3% against rl-magnet, the same as against the champion (67.2%, note 0029) and much less than rl-pfsp (83.7%) or es-pfsp (86.1%).
