# 0029 hunter

2026-12-14

## Hypothesis

Exploitability (from the poker research): an RL hunter trained only against the frozen champion rl-maniac2-mem, warm-started from it, finds a best response that wins at least 55% against it. Less than 55% means the champion is hard to exploit with this architecture.

## Command

```
pnpm lab rl --iterations 15 --updates 30 --batch 400 --partidos 1 --memory 1 --init rl-maniac2-mem --lr 0.003 --self 0 --league 0 --pool rl-maniac2-mem --eval-pool rl-maniac2-mem --gate smart-tuned-1 --seed 29 --workers 2 --slug hunter --hypothesis 'Exploitability (from the poker research): an RL hunter trained only against the frozen champion rl-maniac2-mem, warm-started from it, finds a best response that wins at least 55% against it. Less than 55% means the champion is hard to exploit with this architecture.'
```

## Results

Gate: smart-tuned-1; eval: 2,000 duplicate partido pairs per opponent, seed 7, over rl-maniac2-mem.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot        |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | --------------- |
| 1         | 166,189       | 0.011       | 0.28    | 56.5%             | +25.8% +/- 1.5   | yes (league 1)  |
| 2         | 335,170       | 0.028       | 0.27    | 58.7%             | +28.0% +/- 1.6   | yes (league 2)  |
| 3         | 503,097       | 0.061       | 0.27    | 60.3%             | +29.6% +/- 1.6   | yes (league 3)  |
| 4         | 671,675       | 0.063       | 0.29    | 60.3%             | +29.6% +/- 1.6   | no              |
| 5         | 834,392       | 0.077       | 0.30    | 62.2%             | +31.5% +/- 1.7   | yes (league 4)  |
| 6         | 993,493       | 0.101       | 0.28    | 63.0%             | +32.3% +/- 1.7   | yes (league 5)  |
| 7         | 1,152,365     | 0.114       | 0.28    | 62.7%             | +31.9% +/- 1.7   | no              |
| 8         | 1,312,188     | 0.105       | 0.29    | 63.4%             | +32.6% +/- 1.7   | yes (league 6)  |
| 9         | 1,471,586     | 0.116       | 0.29    | 65.2%             | +34.4% +/- 1.7   | yes (league 7)  |
| 10        | 1,625,640     | 0.094       | 0.32    | 63.6%             | +32.9% +/- 1.7   | no              |
| 11        | 1,777,605     | 0.107       | 0.30    | 65.0%             | +34.3% +/- 1.7   | no              |
| 12        | 1,930,888     | 0.124       | 0.31    | 65.6%             | +34.9% +/- 1.7   | yes (league 8)  |
| 13        | 2,083,695     | 0.118       | 0.34    | 66.6%             | +35.9% +/- 1.7   | yes (league 9)  |
| 14        | 2,233,781     | 0.124       | 0.35    | 67.0%             | +36.2% +/- 1.7   | yes (league 10) |
| 15        | 2,381,593     | 0.144       | 0.35    | 67.1%             | +36.4% +/- 1.7   | yes (league 11) |

### Fresh-seed check (seed 1001, 4,000 pairs), hunter against the champion and others; base column: smart-tuned-1

| Opponent       | hunter        | smart-tuned-1 | Difference     |
| -------------- | ------------- | ------------- | -------------- |
| odds2-pool-1   | 62.6% +/- 0.8 | 28.8% +/- 0.8 | +33.8% +/- 1.2 |
| caller         | 67.2% +/- 0.8 | 77.4% +/- 0.8 | -10.2% +/- 0.9 |
| rl-maniac2-mem | 67.2% +/- 0.8 | 30.8% +/- 0.8 | +36.4% +/- 1.2 |
| prolijo        | 83.5% +/- 0.7 | 96.5% +/- 0.4 | -13.0% +/- 0.7 |
| pool           | 70.1% +/- 0.5 | 58.4% +/- 0.4 | +11.7% +/- 0.6 |

## Verdict

Verdict: keep

Confirmed: the champion is exploitable. A hunter trained only against the frozen champion (2.4M manos, about 5 min) wins 67.2% +/- 0.8 against it on a fresh seed, while it is a poor bot overall (caller 67.2%, prolijo 83.5%). In poker terms the champion is far from an equilibrium: one best-response step gains 17 points. The fix is the league: train the main agent against its exploiters (note 0031).
