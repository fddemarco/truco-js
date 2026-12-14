# 0038 rl-psro

2026-12-14

## Hypothesis

PSRO step: training rl-magnet against the Nash mixture of the population meta-game (rl-magnet 35%, hunter3 45%, maniac 20%, from a round robin of 11 champions, exploiters and pool bots) beats rl-magnet over that population and leaves a policy a fresh hunter exploits less than rl-magnet's.

## Command

```
pnpm lab rl --iterations 12 --updates 30 --batch 400 --partidos 1 --memory 1 --nash 1 --nash-from population --magnet 0.5 --init rl-magnet --lr 0.002 --ema 0.98 --self 0.1 --league 0.1 --pool rl-maniac2-mem,rl-pfsp,es-pfsp,rl-league,rl-magnet,hunter,hunter2,hunter3,odds2-pool-1,smart-tuned-1,maniac --eval-pool rl-maniac2-mem,rl-pfsp,es-pfsp,rl-league,rl-magnet,hunter,hunter2,hunter3,odds2-pool-1,smart-tuned-1,maniac --gate rl-magnet --seed 38 --workers 2 --slug rl-psro --hypothesis 'PSRO step: training rl-magnet against the Nash mixture of the population meta-game (rl-magnet 35%, hunter3 45%, maniac 20%, from a round robin of 11 champions, exploiters and pool bots) beats rl-magnet over that population and leaves a policy a fresh hunter exploits less than rl-magnet'\''s.'
```

## Results

Gate: rl-magnet; eval: 2,000 duplicate partido pairs per opponent, seed 7, over rl-maniac2-mem, rl-pfsp, es-pfsp, rl-league, rl-magnet, hunter, hunter2, hunter3, odds2-pool-1, smart-tuned-1, maniac.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot        |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | --------------- |
| 1         | 144,140       | -0.000      | 0.29    | 53.6%             | +0.2% +/- 0.1    | yes (league 1)  |
| 2         | 290,792       | -0.002      | 0.29    | 53.9%             | +0.4% +/- 0.1    | yes (league 2)  |
| 3         | 438,858       | -0.015      | 0.30    | 54.1%             | +0.6% +/- 0.2    | yes (league 3)  |
| 4         | 587,436       | 0.011       | 0.29    | 54.2%             | +0.7% +/- 0.2    | yes (league 4)  |
| 5         | 735,596       | 0.011       | 0.29    | 54.4%             | +1.0% +/- 0.2    | yes (league 5)  |
| 6         | 881,897       | 0.015       | 0.30    | 54.7%             | +1.2% +/- 0.2    | yes (league 6)  |
| 7         | 1,029,212     | 0.020       | 0.30    | 54.8%             | +1.3% +/- 0.2    | yes (league 7)  |
| 8         | 1,177,565     | 0.021       | 0.30    | 55.0%             | +1.5% +/- 0.3    | yes (league 8)  |
| 9         | 1,324,702     | 0.036       | 0.30    | 55.2%             | +1.7% +/- 0.3    | yes (league 9)  |
| 10        | 1,473,418     | 0.029       | 0.30    | 55.5%             | +2.0% +/- 0.3    | yes (league 10) |
| 11        | 1,622,036     | 0.047       | 0.30    | 55.6%             | +2.2% +/- 0.3    | yes (league 11) |
| 12        | 1,770,726     | 0.036       | 0.30    | 55.7%             | +2.3% +/- 0.3    | yes (league 12) |

## Results

### Fresh seed (3001), full pool

`pnpm lab eval rl-psro --vs rl-maniac2-mem --seed 3001 --ladder 2000,10000`: **+0.2% +/- 0.2** over the pool, 53.8% +/- 0.8 head to head against the champion. Exploitability (note 0039): a hunter reaches 84.9% after 8 iterations, against 67% for the champion and rl-magnet.

## Verdict

Verdict: drop

Beats the champion head to head (53.8%) and +0.2% over the pool on a fresh seed, but a hunter beats it 84.9% (note 0039) against the champion's 67%: not promoted. The meta-game needs more strategies before its Nash mixture is a good training distribution.
