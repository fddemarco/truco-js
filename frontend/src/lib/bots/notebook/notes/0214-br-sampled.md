# 0214 br-sampled

2026-12-30

## Hypothesis

The same best response, trained against the champion drawing its moves from its policy, wins at least 3 points less than against the champion that plays its likeliest move (br-greedy).

## Command

```
pnpm lab team deep --players 6 --init team-senas-redonda-9 --partidos 200000 --checks 4 --check-units 150 --price-every 6 --self 0 --mixed 0 --mute 0 --pool sampled/team-senas-redonda-9 --seed 301 --slug br-sampled --hypothesis 'The same best response, trained against the champion drawing its moves from its policy, wins at least 3 points less than against the champion that plays its likeliest move (br-greedy).'
```

## Results

Gate: local-sheriff-table@live; checks: 150 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 52.0%             | +41.7% +/- 5.2   |
| 7       | 50,000           | 60.7%           | 0.27    | 68.3%             | +58.0% +/- 5.9   |
| 13      | 100,000          | 70.1%           | 0.25    | 68.0%             | +57.7% +/- 5.8   |
| 18      | 150,000          | 72.8%           | 0.24    | 72.3%             | +62.0% +/- 5.7   |
| 24      | 200,000          | 74.2%           | 0.23    | 76.0%             | +65.7% +/- 5.5   |

1463 s.

## Verdict

Verdict: drop

Refuted: 71.5% +/- 1.6 against the champion that draws its moves, 1.1 points less than note 0213's 72.6% +/- 1.5 against the one that doesn't, within the margins (1,500 pairs, seed 95000). It wins 73.2% +/- 1.5 against the champion as it plays. Drawing the moves doesn't make it harder to beat: the weakness is the policy.
