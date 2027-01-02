# 0001 threshold-tuned

2026-12-14

## Hypothesis

Tuning the threshold family from bluffer's params beats bluffer by at least 2 points of win rate against the pool, in the replay on a fresh seed.

## Command

```
pnpm lab tune threshold --hypothesis 'Tuning the threshold family from bluffer'\''s params beats bluffer by at least 2 points of win rate against the pool, in the replay on a fresh seed.' --slug threshold-tuned
```

## Results

Tuned on seed 1; replayed on seed 1001 against the untuned bot.

### threshold-tuned-1 (saved; tuning score 0.8168)

`{"card_order":"cheapest_winner","envido_sing_threshold":0,"envido_call":"envido","envido_accept_threshold":27,"envido_raise_threshold":31,"truco_sing_threshold":11,"truco_accept_threshold":7,"truco_raise_threshold":14,"bluff":0.824}`

**threshold-tuned-1 vs bluffer: +18.1% +/- 0.6 (better)**, matches won, paired over the pool

2,000 duplicate match pairs per opponent, seed 1001, target 30, 0.6 s. ms per decision: threshold-tuned-1 mean 0.0002, p50 0.0001, p95 0.0002; bluffer mean 0.0002, p50 0.0002, p95 0.0003.

| Opponent     | threshold-tuned-1 | bluffer        | Difference     |
| ------------ | ----------------- | -------------- | -------------- |
| champion     | 79.4% +/- 1.1     | 49.7% +/- 1.0  | +29.7% +/- 1.5 |
| envido lover | 84.6% +/- 1.0     | 61.5% +/- 1.4  | +23.2% +/- 1.6 |
| random       | 92.4% +/- 0.8     | 79.8% +/- 1.2  | +12.7% +/- 1.4 |
| thrifty      | 93.9% +/- 0.7     | 65.2% +/- 1.4  | +28.7% +/- 1.4 |
| tidy         | 94.0% +/- 0.7     | 79.8% +/- 1.1  | +14.1% +/- 1.1 |
| cautious     | 100.0% +/- 0.0    | 100.0% +/- 0.0 | 0.0% +/- 0.0   |
| pool         | 90.7% +/- 0.4     | 72.7% +/- 0.5  | +18.1% +/- 0.6 |

### threshold-tuned-2 (saved; tuning score 0.8157)

`{"card_order":"cheapest_winner","envido_sing_threshold":7,"envido_call":"envido","envido_accept_threshold":28,"envido_raise_threshold":31,"truco_sing_threshold":11,"truco_accept_threshold":5,"truco_raise_threshold":11,"bluff":0.728}`

**threshold-tuned-2 vs bluffer: +18.3% +/- 0.6 (better)**, matches won, paired over the pool

2,000 duplicate match pairs per opponent, seed 1001, target 30, 0.5 s. ms per decision: threshold-tuned-2 mean 0.0002, p50 0.0002, p95 0.0002; bluffer mean 0.0002, p50 0.0002, p95 0.0002.

| Opponent     | threshold-tuned-2 | bluffer        | Difference     |
| ------------ | ----------------- | -------------- | -------------- |
| champion     | 77.2% +/- 1.2     | 49.7% +/- 1.0  | +27.6% +/- 1.5 |
| envido lover | 85.7% +/- 1.0     | 61.5% +/- 1.4  | +24.2% +/- 1.6 |
| thrifty      | 92.2% +/- 0.8     | 65.2% +/- 1.4  | +27.0% +/- 1.4 |
| tidy         | 94.0% +/- 0.7     | 79.8% +/- 1.1  | +14.2% +/- 1.1 |
| random       | 96.5% +/- 0.6     | 79.8% +/- 1.2  | +16.7% +/- 1.3 |
| cautious     | 100.0% +/- 0.0    | 100.0% +/- 0.0 | 0.0% +/- 0.0   |
| pool         | 90.9% +/- 0.4     | 72.7% +/- 0.5  | +18.3% +/- 0.6 |

### threshold-tuned-3 (saved; tuning score 0.8152)

`{"card_order":"cheapest_winner","envido_sing_threshold":2,"envido_call":"envido","envido_accept_threshold":27,"envido_raise_threshold":31,"truco_sing_threshold":11,"truco_accept_threshold":5,"truco_raise_threshold":13,"bluff":0.843}`

**threshold-tuned-3 vs bluffer: +17.9% +/- 0.7 (better)**, matches won, paired over the pool

2,000 duplicate match pairs per opponent, seed 1001, target 30, 0.5 s. ms per decision: threshold-tuned-3 mean 0.0002, p50 0.0002, p95 0.0002; bluffer mean 0.0002, p50 0.0002, p95 0.0002.

| Opponent     | threshold-tuned-3 | bluffer        | Difference     |
| ------------ | ----------------- | -------------- | -------------- |
| champion     | 78.7% +/- 1.1     | 49.7% +/- 1.0  | +29.0% +/- 1.5 |
| envido lover | 84.5% +/- 1.0     | 61.5% +/- 1.4  | +23.1% +/- 1.6 |
| thrifty      | 93.0% +/- 0.8     | 65.2% +/- 1.4  | +27.8% +/- 1.5 |
| tidy         | 93.2% +/- 0.8     | 79.8% +/- 1.1  | +13.3% +/- 1.1 |
| random       | 94.1% +/- 0.7     | 79.8% +/- 1.2  | +14.3% +/- 1.3 |
| cautious     | 100.0% +/- 0.0    | 100.0% +/- 0.0 | 0.0% +/- 0.0   |
| pool         | 90.6% +/- 0.4     | 72.7% +/- 0.5  | +17.9% +/- 0.7 |

## Verdict

Verdict: keep

Kept threshold-tuned-1: +18.1% +/- 0.6 of matches won over bluffer, paired over the pool on a fresh seed (2,000 duplicate pairs per opponent), better against every opponent but cautious (both 100%). The three replayed configs agree: sing envido with almost any tally (threshold 0-7) but accept only 27+, cheapest winner card order, accept truco with a 5-7, bluff truco 70-85% of the time. That is an exploit of a pool of threshold bots, which fold too often: the champion now joins the pool, and the next ideas should be judged against a pool that punishes bluffs.
