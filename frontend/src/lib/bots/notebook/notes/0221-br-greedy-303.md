# 0221 br-greedy-303

2026-12-30

## Hypothesis

With another seed, the best response of note 0213 wins within 3 points of its 72.6% against the champion.

## Command

```
pnpm lab team deep --players 6 --init team-senas-redonda-9 --partidos 200000 --checks 4 --check-units 150 --price-every 6 --self 0 --mixed 0 --mute 0 --pool team-senas-redonda-9 --seed 303 --state /mnt/project-files/bots-training/review/br-greedy-303.json --slug br-greedy-303 --hypothesis 'With another seed, the best response of note 0213 wins within 3 points of its 72.6% against the champion.'
```

## Results

Gate: local-sheriff-table@live; checks: 150 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 49.3%             | +37.3% +/- 5.7   |
| 12      | 50,000           | 60.4%           | 0.26    | 70.0%             | +58.0% +/- 6.3   |
| 22      | 100,000          | 70.6%           | 0.25    | 75.0%             | +63.0% +/- 5.4   |
| 32      | 150,000          | 73.1%           | 0.24    | 75.7%             | +63.7% +/- 5.5   |
| 37      | 200,000          | 74.0%           | 0.23    | 72.7%             | +60.7% +/- 5.7   |

2253 s.

## Verdict

Verdict: keep

Confirmed: 73.6% +/- 1.5 against the champion on note 0213's deals (72.6% there), by the same means: 5.0 to 5.1 faltas a partido, most of them to raise. 31.1% against the champion that answers the falta by its chance (`reads-falta/50`), and 41.3% and 38.3% against tuned and sheriff with partners.
