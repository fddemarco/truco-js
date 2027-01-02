# 0071 hunter-straight

2026-12-21

## Hypothesis

Exploitability of note 0070's rl-straight-2-clutch: a hunter with note 0029's settings (seed 29) wins no more against it than the 67.2% it won against the champion.

## Command

```
pnpm lab rl --iterations 15 --updates 30 --batch 400 --matches 1 --memory 1 --init rl-straight-2-clutch --lr 0.003 --self 0 --league 0 --pool rl-straight-2-clutch --eval-pool rl-straight-2-clutch --gate smart-tuned-1 --seed 29 --workers 2 --slug hunter-straight --hypothesis 'Exploitability of note 0070'\''s rl-straight-2-clutch: a hunter with note 0029'\''s settings (seed 29) wins no more against it than the 67.2% it won against the champion.'
```

## Results

Gate: smart-tuned-1; eval: 2,000 duplicate match pairs per opponent, seed 7, over rl-straight-2-clutch.

| Iteration | Hands trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot        |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | --------------- |
| 1         | 167,226       | 0.001       | 0.29    | 55.0%             | +27.8% +/- 1.5   | yes (league 1)  |
| 2         | 334,315       | 0.024       | 0.31    | 58.6%             | +31.4% +/- 1.6   | yes (league 2)  |
| 3         | 491,962       | 0.038       | 0.33    | 58.7%             | +31.4% +/- 1.6   | yes (league 3)  |
| 4         | 647,899       | 0.049       | 0.34    | 60.5%             | +33.3% +/- 1.6   | yes (league 4)  |
| 5         | 805,135       | 0.067       | 0.33    | 62.9%             | +35.7% +/- 1.7   | yes (league 5)  |
| 6         | 964,441       | 0.105       | 0.31    | 63.0%             | +35.8% +/- 1.7   | yes (league 6)  |
| 7         | 1,114,455     | 0.092       | 0.33    | 61.5%             | +34.2% +/- 1.6   | no              |
| 8         | 1,266,383     | 0.104       | 0.33    | 62.7%             | +35.5% +/- 1.6   | no              |
| 9         | 1,414,511     | 0.111       | 0.33    | 63.4%             | +36.2% +/- 1.7   | yes (league 7)  |
| 10        | 1,562,379     | 0.118       | 0.32    | 62.7%             | +35.4% +/- 1.6   | no              |
| 11        | 1,712,625     | 0.127       | 0.34    | 64.2%             | +37.0% +/- 1.7   | yes (league 8)  |
| 12        | 1,859,406     | 0.141       | 0.33    | 67.1%             | +39.9% +/- 1.7   | yes (league 9)  |
| 13        | 2,007,974     | 0.159       | 0.30    | 67.0%             | +39.8% +/- 1.7   | no              |
| 14        | 2,152,775     | 0.156       | 0.30    | 67.3%             | +40.1% +/- 1.7   | yes (league 10) |
| 15        | 2,296,457     | 0.133       | 0.32    | 66.6%             | +39.4% +/- 1.7   | no              |

## Verdict

Verdict: keep

Hunter at note 0029's settings: 66.6% against rl-straight-2-clutch after 2.3M hands (best gate 67.3%), the same as the 67.2% it won against the champion: this hunter finds no more to exploit. Promote.
