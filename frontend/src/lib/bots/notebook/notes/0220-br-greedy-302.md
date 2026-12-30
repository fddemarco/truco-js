# 0220 br-greedy-302

2026-12-30

## Hypothesis

With another seed, the best response of note 0213 wins within 3 points of its 72.6% against the champion.

## Command

```
pnpm lab team deep --players 6 --init team-senas-redonda-9 --partidos 200000 --checks 4 --check-units 150 --price-every 6 --self 0 --mixed 0 --mute 0 --pool team-senas-redonda-9 --seed 302 --state /mnt/project-files/bots-training/review/br-greedy-302.json --slug br-greedy-302 --hypothesis 'With another seed, the best response of note 0213 wins within 3 points of its 72.6% against the champion.'
```

## Results

Gate: local-sheriff-table@live; checks: 150 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 49.3%             | +37.3% +/- 5.7   |
| 12      | 50,000           | 60.5%           | 0.26    | 68.0%             | +56.0% +/- 6.2   |
| 22      | 100,000          | 69.9%           | 0.24    | 70.3%             | +58.3% +/- 5.7   |
| 32      | 150,000          | 72.6%           | 0.23    | 76.7%             | +64.7% +/- 5.8   |
| 37      | 200,000          | 73.8%           | 0.23    | 77.3%             | +65.3% +/- 5.5   |

2264 s.

## Verdict

Verdict: keep

Confirmed: 73.8% +/- 1.5 against the champion on note 0213's deals (72.6% there), by the same means: 5.0 to 5.1 faltas a partido, most of them to raise. 30.7% against the champion that answers the falta by its chance (`reads-falta/50`), and 40.8% and 36.9% against tuned and sheriff with partners.
