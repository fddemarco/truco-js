# 0034 hunter3

2026-12-14

## Hypothesis

Attribution for note 0033: a fresh hunter against rl-pfsp (before ES), trained the same way, exploits it about as much as note 0029's hunter exploited rl-maniac2-mem (67%). If it exploits it much less than note 0033's hunter exploits es-pfsp, ES made the policy brittle.

## Command

```
pnpm lab rl --iterations 15 --updates 30 --batch 400 --partidos 1 --memory 1 --init rl-pfsp --lr 0.003 --self 0 --league 0 --pool rl-pfsp --eval-pool rl-pfsp --gate smart-tuned-1 --seed 33 --workers 2 --slug hunter3 --hypothesis 'Attribution for note 0033: a fresh hunter against rl-pfsp (before ES), trained the same way, exploits it about as much as note 0029'\''s hunter exploited rl-maniac2-mem (67%). If it exploits it much less than note 0033'\''s hunter exploits es-pfsp, ES made the policy brittle.'
```

## Results

Gate: smart-tuned-1; eval: 2,000 duplicate partido pairs per opponent, seed 7, over rl-pfsp.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot        |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | --------------- |
| 1         | 140,683       | 0.034       | 0.34    | 60.3%             | +36.9% +/- 1.6   | yes (league 1)  |
| 2         | 288,278       | 0.134       | 0.32    | 69.5%             | +46.0% +/- 1.7   | yes (league 2)  |
| 3         | 438,809       | 0.193       | 0.30    | 75.1%             | +51.6% +/- 1.8   | yes (league 3)  |
| 4         | 584,591       | 0.220       | 0.32    | 75.5%             | +52.0% +/- 1.8   | yes (league 4)  |
| 5         | 736,859       | 0.274       | 0.28    | 78.0%             | +54.6% +/- 1.7   | yes (league 5)  |
| 6         | 882,821       | 0.261       | 0.29    | 77.8%             | +54.4% +/- 1.8   | no              |
| 7         | 1,025,351     | 0.274       | 0.30    | 78.0%             | +54.6% +/- 1.8   | no              |
| 8         | 1,172,227     | 0.335       | 0.28    | 81.5%             | +58.1% +/- 1.7   | yes (league 6)  |
| 9         | 1,318,626     | 0.324       | 0.28    | 82.7%             | +59.2% +/- 1.7   | yes (league 7)  |
| 10        | 1,458,988     | 0.348       | 0.27    | 82.7%             | +59.3% +/- 1.7   | yes (league 8)  |
| 11        | 1,606,285     | 0.363       | 0.26    | 82.8%             | +59.4% +/- 1.7   | yes (league 9)  |
| 12        | 1,745,745     | 0.354       | 0.27    | 81.7%             | +58.3% +/- 1.7   | no              |
| 13        | 1,884,547     | 0.370       | 0.26    | 83.5%             | +60.1% +/- 1.7   | yes (league 10) |
| 14        | 2,024,112     | 0.399       | 0.26    | 84.7%             | +61.3% +/- 1.7   | yes (league 11) |
| 15        | 2,162,257     | 0.382       | 0.26    | 83.7%             | +60.2% +/- 1.7   | no              |

## Verdict

Verdict: keep

Confirmed: the exploitability came from prioritized opponents, not from ES. A fresh hunter wins 83.7% against rl-pfsp at the gate (seed 7), about what note 0033's hunter gets against es-pfsp (86%) and far above note 0029's 67% against rl-maniac2-mem. Drawing the opponents it loses to most specializes the policy against the fixed pool; the price is a bigger hole against a learner.
