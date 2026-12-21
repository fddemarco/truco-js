# 0068 rl-derecho-2

2026-12-21

## Hypothesis

Continuing rl-derecho (note 0067) at 2.5x the learning rate, sharper prioritized opponents (pfsp 3) and half the self and league share, for 20 iterations, stops paying derecho's real envido with 24-26 of tanto and gains >= 1% of partidos over the pool at the gate.

## Command

```
pnpm lab rl --iterations 20 --updates 30 --batch 400 --partidos 1 --memory 1 --pfsp 3 --magnet 0.5 --init rl-derecho --lr 0.005 --ema 0.98 --self 0.1 --league 0.1 --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,calculista,derecho --eval-pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,derecho --gate rl-maniac2-mem --seed 69 --slug rl-derecho-2 --hypothesis 'Continuing rl-derecho (note 0067) at 2.5x the learning rate, sharper prioritized opponents (pfsp 3) and half the self and league share, for 20 iterations, stops paying derecho'\''s real envido with 24-26 of tanto and gains >= 1% of partidos over the pool at the gate.'
```

## Results

Gate: rl-maniac2-mem; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, rl-partido-nomem, caller, sheriff, mentiroso, envidioso, prolijo, maniac, scorekeeper, mirror, trampero, shover, camaleon, derecho.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot        |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | --------------- |
| 1         | 139,030       | 0.224       | 0.27    | 80.4%             | +0.3% +/- 0.1    | yes (league 1)  |
| 2         | 281,264       | 0.198       | 0.27    | 80.4%             | +0.3% +/- 0.1    | no              |
| 3         | 424,511       | 0.195       | 0.28    | 80.5%             | +0.3% +/- 0.2    | yes (league 2)  |
| 4         | 568,976       | 0.173       | 0.27    | 80.6%             | +0.4% +/- 0.2    | yes (league 3)  |
| 5         | 713,904       | 0.185       | 0.28    | 80.6%             | +0.5% +/- 0.2    | yes (league 4)  |
| 6         | 857,823       | 0.180       | 0.28    | 80.6%             | +0.5% +/- 0.2    | yes (league 5)  |
| 7         | 1,000,201     | 0.198       | 0.28    | 80.6%             | +0.5% +/- 0.2    | yes (league 6)  |
| 8         | 1,143,252     | 0.163       | 0.28    | 80.6%             | +0.5% +/- 0.2    | yes (league 7)  |
| 9         | 1,287,672     | 0.187       | 0.28    | 80.6%             | +0.5% +/- 0.2    | no              |
| 10        | 1,431,585     | 0.166       | 0.28    | 80.7%             | +0.6% +/- 0.2    | yes (league 8)  |
| 11        | 1,575,439     | 0.194       | 0.28    | 80.8%             | +0.6% +/- 0.2    | yes (league 9)  |
| 12        | 1,718,194     | 0.194       | 0.28    | 80.8%             | +0.7% +/- 0.2    | yes (league 10) |
| 13        | 1,862,569     | 0.186       | 0.28    | 80.8%             | +0.7% +/- 0.2    | yes (league 11) |
| 14        | 2,005,561     | 0.201       | 0.28    | 80.9%             | +0.7% +/- 0.2    | yes (league 12) |
| 15        | 2,149,026     | 0.194       | 0.28    | 80.9%             | +0.8% +/- 0.2    | yes (league 13) |
| 16        | 2,292,028     | 0.211       | 0.28    | 81.0%             | +0.9% +/- 0.2    | yes (league 14) |
| 17        | 2,435,779     | 0.201       | 0.28    | 81.0%             | +0.9% +/- 0.2    | no              |
| 18        | 2,579,345     | 0.190       | 0.28    | 81.1%             | +0.9% +/- 0.2    | yes (league 15) |
| 19        | 2,724,275     | 0.200       | 0.28    | 81.1%             | +1.0% +/- 0.2    | yes (league 16) |
| 20        | 2,868,534     | 0.188       | 0.28    | 81.1%             | +1.0% +/- 0.2    | yes (league 17) |

## Verdict

Verdict: iterate

+1.0% +/- 0.2 over the pool at the gate after 2.9M manos, meeting the hypothesis's pool half, but it still pays derecho's real envido with 24-26 of tanto every time and wins none: the pool's raisers are mostly bluffers (shover raises about 8.6 times a partido, derecho 0.5), so paying stays right on average. Its pool gain goes to a fresh-seed eval with clutch (note 0070).
