# 0113 bandit-styles

2026-12-23

## Hypothesis

veleta has a style of its own: its nearest bot of the table is farther than the median distance between a bot of the table and its nearest one. hedger doesn't, because odds2-pool-1 is one of its arms and is already at the table. The bar was set after a first look at these distances with other settings and deals.

## Command

```
pnpm lab style hedger,hedger-exp3,veleta --slug bandit-styles --hypothesis 'veleta has a style of its own: its nearest bot of the table is farther than the median distance between a bot of the table and its nearest one. hedger doesn'\''t, because odds2-pool-1 is one of its arms and is already at the table. The bar was set after a first look at these distances with other settings and deals.'
```

## Results

Share of its moves that differ from each bot of the table. The bar is the median distance from a bot of the table to its nearest one: 23.4%.

| Bot         | Nearest            | Next         | Next              | Itself, other deals | Own style |
| ----------- | ------------------ | ------------ | ----------------- | ------------------- | --------- |
| hedger      | odds2-pool-1 14.6% | mirror 22.8% | scorekeeper 23.9% | 5.1%                | no        |
| hedger-exp3 | odds2-pool-1 18.9% | mirror 25.1% | scorekeeper 25.5% | 5.2%                | no        |
| veleta      | odds2-pool-1 28.4% | mirror 36.0% | scorekeeper 37.0% | 4.4%                | yes       |

| Bot of the table | Nearest           |
| ---------------- | ----------------- |
| deep-32-long     | zorro 43.1%       |
| odds2-pool-1     | scorekeeper 23.4% |
| scorekeeper      | remador 6.1%      |
| remador          | scorekeeper 6.1%  |
| codicioso        | mirror 8.9%       |
| zorro            | remador 13.5%     |
| mirror           | codicioso 8.9%    |
| sheriff          | scorekeeper 42.8% |
| mentiroso        | mirror 43.1%      |
| maniac           | mentiroso 64.4%   |
| envidioso        | sheriff 45.2%     |

## Verdict

Verdict: keep

Held. veleta's nearest bot is odds2-pool-1 at 28.4%, over the bar of 23.4%; hedger is at 14.6% from it and Exp3 at 18.9%. Among the bots already at the table, scorekeeper, remador, codicioso, mirror and zorro play much alike (6% to 14% from the nearest).
