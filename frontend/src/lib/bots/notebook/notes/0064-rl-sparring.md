# 0064 rl-sparring

2026-12-16

## Hypothesis

Fine-tuning the champion with the new sparring partners (trampero, calculista, shover, camaleon) in its training pool, prioritized opponents and magnet 0.5, gains >= 0.5% of partidos over a pool that includes them, without losing ground to odds2-pool-1.

## Command

```
pnpm lab rl --iterations 8 --updates 30 --batch 400 --partidos 1 --memory 1 --pfsp 2 --magnet 0.5 --init rl-maniac2-mem --lr 0.002 --ema 0.98 --self 0.2 --league 0.2 --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,calculista --eval-pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon --gate rl-maniac2-mem --seed 64 --slug rl-sparring --hypothesis 'Fine-tuning the champion with the new sparring partners (trampero, calculista, shover, camaleon) in its training pool, prioritized opponents and magnet 0.5, gains >= 0.5% of partidos over a pool that includes them, without losing ground to odds2-pool-1.'
```

## Results

Gate: rl-maniac2-mem; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, rl-partido-nomem, caller, sheriff, mentiroso, envidioso, prolijo, maniac, scorekeeper, mirror, trampero, shover, camaleon.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 1         | 136,739       | 0.224       | 0.27    | 80.4%             | -0.0% +/- 0.1    | yes (league 1) |
| 2         | 280,549       | 0.164       | 0.28    | 80.4%             | +0.0% +/- 0.1    | yes (league 2) |
| 3         | 425,434       | 0.157       | 0.28    | 80.5%             | +0.1% +/- 0.1    | yes (league 3) |
| 4         | 568,516       | 0.155       | 0.28    | 80.5%             | +0.1% +/- 0.1    | yes (league 4) |
| 5         | 709,790       | 0.182       | 0.28    | 80.5%             | +0.1% +/- 0.1    | yes (league 5) |
| 6         | 853,814       | 0.167       | 0.28    | 80.5%             | +0.1% +/- 0.1    | yes (league 6) |
| 7         | 998,089       | 0.184       | 0.28    | 80.6%             | +0.2% +/- 0.1    | yes (league 7) |
| 8         | 1,141,515     | 0.161       | 0.28    | 80.6%             | +0.2% +/- 0.1    | yes (league 8) |

## Verdict

Verdict: drop

+0.2% +/- 0.1 at the gate after 1.1M manos, the best of 8 gated evals (note 0018: that overstates by 2-3%), under the +0.5% hypothesis. The sparring partners are already beaten 81-93% by the champion; fine-tuning the same 32-unit net on them moves little, as in notes 0016-0019.
