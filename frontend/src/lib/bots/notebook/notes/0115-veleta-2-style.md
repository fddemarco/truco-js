# 0115 veleta-2-style

2026-12-23

## Hypothesis

veleta-2 has a style of its own by the bar of note 0113, on fresh deals: its nearest bot of the table is farther than the median distance between a bot of the table and its nearest one.

## Command

```
pnpm lab style veleta-2,veleta-2-fixed --seed 8000 --partidos 400 --slug veleta-2-style --hypothesis 'veleta-2 has a style of its own by the bar of note 0113, on fresh deals: its nearest bot of the table is farther than the median distance between a bot of the table and its nearest one.'
```

## Results

Share of its moves that differ from each bot of the table. The bar is the median distance from a bot of the table to its nearest one: 23.8%.

| Bot            | Nearest            | Next              | Next              | Itself, other deals | Own style |
| -------------- | ------------------ | ----------------- | ----------------- | ------------------- | --------- |
| veleta-2       | odds2-pool-1 25.8% | mirror 32.7%      | scorekeeper 32.8% | 3.3%                | yes       |
| veleta-2-fixed | odds2-pool-1 25.3% | scorekeeper 31.8% | mirror 32.1%      | 3.8%                | yes       |

| Bot of the table | Nearest           |
| ---------------- | ----------------- |
| deep-32-long     | zorro 42.8%       |
| odds2-pool-1     | scorekeeper 23.8% |
| scorekeeper      | remador 5.5%      |
| remador          | scorekeeper 5.5%  |
| codicioso        | mirror 8.1%       |
| zorro            | remador 13.3%     |
| mirror           | codicioso 8.1%    |
| sheriff          | scorekeeper 42.6% |
| mentiroso        | mirror 42.1%      |
| maniac           | mentiroso 65.0%   |
| envidioso        | sheriff 45.3%     |

## Verdict

Verdict: keep

Held, by a small margin: its nearest bot is odds2-pool-1 at 25.8% of its moves, over the bar of 23.8%, and the rest are at 32.7% or more. The mixture without learning is as far (25.3%), so the distance comes from the arms and not from the learning.
