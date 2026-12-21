# 0090 hunter-versus

2026-12-21

## Hypothesis

Exploitability of rl-versus at round 10 (note 0087) with clutch: a hunter with note 0071's settings (seed 29) wins no more against it than the 66.6% it won against the champion.

## Command

```
pnpm lab rl --iterations 15 --eval-every 5 --updates 30 --batch 400 --partidos 1 --memory 1 --init rl-versus-10-clutch --lr 0.003 --self 0 --league 0 --pool rl-versus-10-clutch --eval-pool rl-versus-10-clutch --gate smart-tuned-1 --seed 29 --workers 1 --slug hunter-versus --hypothesis 'Exploitability of rl-versus at round 10 (note 0087) with clutch: a hunter with note 0071'\''s settings (seed 29) wins no more against it than the 66.6% it won against the champion.'
```

## Results

Gate: smart-tuned-1; eval: 2,000 duplicate partido pairs per opponent, seed 7, over rl-versus-10-clutch.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 5         | 828,073       | 0.169       | 0.23    | 68.3%             | +45.3% +/- 1.7   | yes (league 1) |
| 10        | 1,648,976     | 0.193       | 0.28    | 74.8%             | +51.8% +/- 1.7   | yes (league 2) |
| 15        | 2,484,253     | 0.593       | 0.20    | 98.0%             | +75.0% +/- 1.2   | yes (league 3) |

## Verdict

Verdict: drop

Refuted: 98.0% at round 15 (68.3% at round 5). The hunter sings falta envido at every chance and the bot refuses almost every one. The same hunter wins 95.9% against the champion, 74.2% against rl-maniac2-mem, 88.4% against odds2-pool-1 and 24.8% against derecho (1,500 partidos each), so note 0071's 66.6% was a floor, not the champion's exploitability.
