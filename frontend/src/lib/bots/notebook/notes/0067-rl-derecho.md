# 0067 rl-derecho

2026-12-21

## Hypothesis

Fine-tuning the champion with derecho (honest envido raises, truco bluffs once a ronda is won, from three human wins) in its pool and three new memory inputs (how often the rival's envido cantos and raises won when querido) gains >= 3% of partidos against derecho and doesn't lose over the rest of the pool.

## Command

```
pnpm lab rl --iterations 10 --updates 30 --batch 400 --partidos 1 --memory 1 --pfsp 2 --magnet 0.5 --init rl-maniac2-mem --lr 0.002 --ema 0.98 --self 0.2 --league 0.2 --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,calculista,derecho --eval-pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,derecho --gate rl-maniac2-mem --seed 67 --slug rl-derecho --hypothesis 'Fine-tuning the champion with derecho (honest envido raises, truco bluffs once a ronda is won, from three human wins) in its pool and three new memory inputs (how often the rival'\''s envido cantos and raises won when querido) gains >= 3% of partidos against derecho and doesn'\''t lose over the rest of the pool.'
```

## Results

Gate: rl-maniac2-mem; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, rl-partido-nomem, caller, sheriff, mentiroso, envidioso, prolijo, maniac, scorekeeper, mirror, trampero, shover, camaleon, derecho.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 1         | 138,094       | 0.237       | 0.27    | 80.1%             | +0.0% +/- 0.1    | yes (league 1) |
| 2         | 283,371       | 0.152       | 0.27    | 80.2%             | +0.0% +/- 0.1    | yes (league 2) |
| 3         | 427,935       | 0.167       | 0.28    | 80.2%             | +0.0% +/- 0.1    | no             |
| 4         | 572,086       | 0.177       | 0.28    | 80.2%             | +0.1% +/- 0.1    | yes (league 3) |
| 5         | 717,033       | 0.153       | 0.28    | 80.2%             | +0.1% +/- 0.1    | no             |
| 6         | 862,552       | 0.169       | 0.28    | 80.3%             | +0.1% +/- 0.1    | yes (league 4) |
| 7         | 1,007,318     | 0.162       | 0.28    | 80.3%             | +0.2% +/- 0.1    | yes (league 5) |
| 8         | 1,152,646     | 0.175       | 0.28    | 80.3%             | +0.2% +/- 0.1    | yes (league 6) |
| 9         | 1,298,338     | 0.168       | 0.28    | 80.4%             | +0.3% +/- 0.1    | yes (league 7) |
| 10        | 1,445,526     | 0.176       | 0.28    | 80.4%             | +0.3% +/- 0.1    | no             |

## Verdict

Verdict: iterate

+0.3% +/- 0.1 over the pool at the gate (derecho included) after 1.4M manos, under the hypothesis. It wins more against derecho (78.6% of partidos against the champion's 74.9%, same deals) but still pays derecho's real envido with 24-26 of tanto every time and wins none: the magnet-held fine-tune barely moves envido answers. Next: the same run longer and sharper (note 0068).
