# 0033 hunter2

2026-12-14

## Hypothesis

A fresh hunter trained against es-pfsp exploits it less than note 0029's hunter exploited rl-maniac2-mem (67%): prioritized opponents and ES made the champion harder to exploit. Below 60% confirms.

## Command

```
pnpm lab rl --iterations 15 --updates 30 --batch 400 --partidos 1 --memory 1 --init es-pfsp --lr 0.003 --self 0 --league 0 --pool es-pfsp --eval-pool es-pfsp --gate smart-tuned-1 --seed 33 --workers 2 --slug hunter2 --hypothesis 'A fresh hunter trained against es-pfsp exploits it less than note 0029'\''s hunter exploited rl-maniac2-mem (67%): prioritized opponents and ES made the champion harder to exploit. Below 60% confirms.'
```

## Results

Gate: smart-tuned-1; eval: 2,000 duplicate partido pairs per opponent, seed 7, over es-pfsp.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot        |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | --------------- |
| 1         | 138,360       | -0.048      | 0.37    | 59.0%             | +40.1% +/- 1.6   | yes (league 1)  |
| 2         | 281,399       | 0.090       | 0.34    | 63.1%             | +44.1% +/- 1.6   | yes (league 2)  |
| 3         | 425,931       | 0.160       | 0.33    | 69.9%             | +50.9% +/- 1.7   | yes (league 3)  |
| 4         | 574,674       | 0.226       | 0.33    | 76.3%             | +57.3% +/- 1.7   | yes (league 4)  |
| 5         | 726,050       | 0.262       | 0.31    | 78.5%             | +59.6% +/- 1.7   | yes (league 5)  |
| 6         | 872,586       | 0.280       | 0.30    | 77.3%             | +58.3% +/- 1.7   | no              |
| 7         | 1,024,062     | 0.308       | 0.27    | 81.3%             | +62.3% +/- 1.7   | yes (league 6)  |
| 8         | 1,169,858     | 0.337       | 0.28    | 81.2%             | +62.3% +/- 1.7   | no              |
| 9         | 1,314,667     | 0.328       | 0.29    | 82.1%             | +63.1% +/- 1.7   | yes (league 7)  |
| 10        | 1,457,915     | 0.360       | 0.30    | 81.4%             | +62.4% +/- 1.7   | no              |
| 11        | 1,599,734     | 0.355       | 0.31    | 83.9%             | +64.9% +/- 1.7   | yes (league 8)  |
| 12        | 1,743,853     | 0.391       | 0.29    | 84.0%             | +65.0% +/- 1.7   | yes (league 9)  |
| 13        | 1,886,967     | 0.377       | 0.28    | 84.9%             | +65.9% +/- 1.6   | yes (league 10) |
| 14        | 2,028,193     | 0.402       | 0.28    | 85.0%             | +66.0% +/- 1.6   | yes (league 11) |
| 15        | 2,170,873     | 0.385       | 0.28    | 85.9%             | +66.9% +/- 1.6   | yes (league 12) |

### Fresh-seed check (seed 1001, 4,000 pairs; base column smart-tuned-1)

| Opponent       | hunter2       | smart-tuned-1 | Difference     |
| -------------- | ------------- | ------------- | -------------- |
| rl-maniac2-mem | 61.2% +/- 0.8 | 30.8% +/- 0.8 | +30.4% +/- 1.2 |
| caller         | 70.8% +/- 0.8 | 77.4% +/- 0.8 | -6.6% +/- 1.0  |
| prolijo        | 72.3% +/- 0.8 | 96.5% +/- 0.4 | -24.1% +/- 0.9 |
| rl-pfsp        | 82.8% +/- 0.7 | 23.8% +/- 0.8 | +59.0% +/- 1.2 |
| es-pfsp        | 86.1% +/- 0.7 | 19.3% +/- 0.8 | +66.8% +/- 1.1 |

For the record, es-pfsp against rl-maniac2-mem on another fresh seed (2001): **+1.3% +/- 0.2 over the pool**, but 47.7% +/- 1.0 head to head.

## Verdict

Verdict: drop

Refuted, and the most important result of the hour: es-pfsp is more exploitable, not less. A fresh hunter wins 86.1% +/- 0.7 against it (and 82.8% against rl-pfsp, 61.2% against rl-maniac2-mem), against note 0029's 67% for the old champion. es-pfsp gains +1.3% over the pool yet loses 47.7% head to head to the old champion. Prioritized opponents and ES climbed the pool by specializing against fixed bots, and a learner finds the holes that leaves. es-pfsp is not promoted: the pool score alone is not a safe promotion rule.
