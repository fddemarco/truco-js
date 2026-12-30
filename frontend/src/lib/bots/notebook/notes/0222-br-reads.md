# 0222 br-reads

2026-12-30

## Hypothesis

Answering the falta envido by its chance of winning (bar 50) closes most of the hole of note 0213: a best response trained against the champion with that rule wins under 60% against it.

## Command

```
pnpm lab team deep --players 6 --init team-senas-redonda-9 --partidos 200000 --checks 4 --check-units 150 --price-every 6 --self 0 --mixed 0 --mute 0 --pool reads-falta/50/team-senas-redonda-9 --seed 301 --state /mnt/project-files/bots-training/review/br-reads.json --slug br-reads --hypothesis 'Answering the falta envido by its chance of winning (bar 50) closes most of the hole of note 0213: a best response trained against the champion with that rule wins under 60% against it.'
```

## Results

Gate: local-sheriff-table@live; checks: 150 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 53.0%             | +41.0% +/- 6.2   |
| 7       | 50,000           | 61.6%           | 0.27    | 67.3%             | +55.3% +/- 6.2   |
| 13      | 100,000          | 67.6%           | 0.25    | 66.7%             | +54.7% +/- 5.7   |
| 19      | 150,000          | 69.8%           | 0.26    | 68.3%             | +56.3% +/- 5.7   |
| 26      | 200,000          | 71.9%           | 0.25    | 76.0%             | +64.0% +/- 5.8   |

1559 s.

## Verdict

Verdict: keep

Refuted: 70.1% +/- 1.5 against the champion with the rule on fresh deals (1,500 pairs, seed 95000), about what br-greedy wins against the plain one (note 0213). The hole moves instead of closing: this one still raises the envido 5.2 times a partido, but bets only 1.9 faltas (br-greedy 4.8). It wins 53.4% +/- 1.6 against the plain champion, 9.3% +/- 1.5 against br-greedy, and 79% and 86% against sheriff and tuned with partners (400 pairs each).
