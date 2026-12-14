# 0035 mixed-policy

2026-12-14

## Hypothesis

Game theory says equilibria in hidden-information games are mixed. Playing the RL policy stochastically (sampling its softmax, `greedy: 0`) instead of greedily makes it harder to exploit: note 0033's hunter wins at least 5 points less against the sampled es-pfsp than against the greedy one (86.1%), at a cost under 1% over the pool.

## Command

```
pnpm lab eval hunter2 --vs smart-tuned-1 --seed 1001 --ladder 4000 --pool es-pfsp-mixed,rl-maniac2-mem-mixed
pnpm lab eval es-pfsp-mixed --vs rl-maniac2-mem --seed 2001 --ladder 4000 --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,caller,sheriff,mentiroso,envidioso,prolijo,cauteloso,ahorrativo,random,maniac,scorekeeper,mirror
```

(`<bot>-mixed.json` is the bot with `greedy: 0`.)

## Results

| Hunter (note 0033) against | Greedy        | Sampled       |
| -------------------------- | ------------- | ------------- |
| es-pfsp                    | 86.1% +/- 0.7 | 77.9% +/- 0.8 |
| rl-maniac2-mem             | 61.2% +/- 0.8 | 62.8% +/- 0.8 |

Over the pool, sampled es-pfsp against greedy rl-maniac2-mem: **-2.1% +/- 0.2** (greedy es-pfsp: +1.3%).

## Verdict

Verdict: drop

Half confirmed: sampling cuts the hunter's edge against es-pfsp by 8 points, but costs 3.4% over the pool, and the hunter was trained against the greedy policy, so a hunter trained against the sampled one would take some of that back. The policy's own probabilities are not an equilibrium mix; mixing has to be learned (a KL penalty toward the averaged policy, or regret matching, from the poker research), not switched on.
