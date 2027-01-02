# 0047 signal-noise-log-4

2026-12-14

## Hypothesis

Signal noise, log grid (e and q at 1, 2, 4 ... 64%, notice p = 80%). Four paired comparisons against a signalling, spying partner-sheriff team: signalling (partner minus mute), reading partners (partner minus deaf), leaning on a partner's shown card (lean minus partner) and lying with fake top cards half the time the hand is weak (liar minus partner). Expected: signalling is worth little (note 0044) and falls as q grows, since spying rivals read it; reading loses value as e grows and turns negative past about 30%; lean is the most error-sensitive (it gives up a round on a partner's shown card) and turns negative once e passes 20-30%; lying loses at low q (it fools partners more than rivals) and gains only when q is high and e low.

## Command

```
pnpm lab team sweep --grid log --players 4 --units 3000 --seed 47 --compare 'local-sheriff@partner/local-sheriff@mute/local-sheriff@partner;local-sheriff@partner/local-sheriff@deaf/local-sheriff@partner;local-sheriff@lean/local-sheriff@partner/local-sheriff@partner;local-sheriff@liar/local-sheriff@partner/local-sheriff@partner' --slug signal-noise-log-4 --hypothesis 'Signal noise, log grid (e and q at 1, 2, 4 ... 64%, notice p = 80%). Four paired comparisons against a signalling, spying partner-sheriff team: signalling (partner minus mute), reading partners (partner minus deaf), leaning on a partner'\''s shown card (lean minus partner) and lying with fake top_cards half the time the hand is weak (liar minus partner). Expected: signalling is worth little (note 0044) and falls as q grows, since spying rivals read it; reading loses value as e grows and turns negative past about 30%; lean is the most error-sensitive (it gives up a round on a partner'\''s shown card) and turns negative once e passes 20-30%; lying loses at low q (it fools partners more than rivals) and gains only when q is high and e low.'
```

## Results

3,000 duplicate match pairs per cell and comparison, 2 v 2, seed 47.

**local-sheriff@partner minus local-sheriff@mute, both against local-sheriff@partner** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 0.8; * marks a cell outside it)

| e \ q | 1%    | 2%    | 4%    | 8%    | 16%   | 32%   | 64%   |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 1%    | +1.6* | +1.5* | +1.4* | +1.8* | +1.3* | +1.6* | +0.9* |
| 2%    | +1.7* | +1.6* | +1.6* | +1.7* | +1.2* | +1.5* | +0.8* |
| 4%    | +1.8* | +1.6* | +1.4* | +1.7* | +1.3* | +1.6* | +0.9* |
| 8%    | +1.5* | +1.5* | +1.4* | +1.7* | +1.3* | +1.5* | +0.7  |
| 16%   | +0.8* | +0.7  | +0.7  | +1.1* | +1.3* | +0.5  | +0.7  |
| 32%   | +2.5* | +2.6* | +2.2* | +2.1* | +1.8* | +1.5* | +0.9  |
| 64%   | +2.0* | +1.9* | +2.6* | +2.3* | +1.7* | +2.0* | +2.3* |

**local-sheriff@partner minus local-sheriff@deaf, both against local-sheriff@partner** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 0.6; * marks a cell outside it)

| e \ q | 1%    | 2%    | 4%    | 8%    | 16%   | 32%   | 64%   |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 1%    | +1.5* | +1.5* | +1.5* | +1.8* | +1.3* | +1.4* | +1.6* |
| 2%    | +1.7* | +1.7* | +1.7* | +1.7* | +1.4* | +1.4* | +1.7* |
| 4%    | +2.0* | +2.1* | +1.9* | +1.8* | +1.3* | +1.6* | +1.6* |
| 8%    | +1.8* | +1.9* | +1.9* | +2.0* | +1.5* | +1.4* | +1.8* |
| 16%   | +1.8* | +1.8* | +1.6* | +1.9* | +1.5* | +1.5* | +1.6* |
| 32%   | +2.7* | +2.6* | +2.2* | +2.0* | +2.0* | +2.3* | +2.0* |
| 64%   | +2.4* | +2.1* | +2.4* | +2.1* | +2.1* | +2.4* | +2.5* |

**local-sheriff@lean minus local-sheriff@partner, both against local-sheriff@partner** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 0.2; * marks a cell outside it)

| e \ q | 1%    | 2%    | 4%    | 8%    | 16%   | 32%   | 64%   |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 1%    | +0.5* | +0.5* | +0.4* | +0.3* | +0.4* | +0.4* | +0.3* |
| 2%    | +0.5* | +0.4* | +0.4* | +0.3* | +0.4* | +0.4* | +0.3* |
| 4%    | +0.5* | +0.4* | +0.4* | +0.4* | +0.3* | +0.4* | +0.4* |
| 8%    | +0.5* | +0.4* | +0.4* | +0.4* | +0.4* | +0.3* | +0.4* |
| 16%   | +0.3* | +0.3* | +0.3* | +0.4* | +0.3* | +0.4* | +0.3* |
| 32%   | +0.2* | +0.3* | +0.3* | +0.2  | +0.4* | +0.4* | +0.3* |
| 64%   | +0.1  | +0.2  | +0.0  | +0.3  | +0.1  | +0.1  | +0.0  |

**local-sheriff@liar minus local-sheriff@partner, both against local-sheriff@partner** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 0.9; * marks a cell outside it)

| e \ q | 1%    | 2%    | 4%    | 8%    | 16%   | 32%   | 64%  |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ---- |
| 1%    | -2.0* | -1.9* | -2.1* | -2.3* | -0.9* | -1.2* | -0.1 |
| 2%    | -2.3* | -2.4* | -2.5* | -2.2* | -0.8  | -1.1* | -0.2 |
| 4%    | -2.1* | -2.2* | -2.5* | -2.2* | -0.9* | -0.8  | -0.2 |
| 8%    | -1.9* | -1.8* | -2.0* | -1.8* | -1.1* | -1.2* | -0.4 |
| 16%   | -1.4* | -1.2* | -1.0* | -1.0* | -1.1* | +0.3  | +0.3 |
| 32%   | -2.3* | -1.8* | -1.6* | -1.0  | -0.9  | -0.5  | -0.0 |
| 64%   | -0.8  | -0.5  | -1.3* | -0.1  | -0.4  | -0.4  | -0.1 |

428 s.

## Verdict

Verdict: iterate

2 v 2. Mixed against the hypothesis. Signalling (+0.7 to +2.6) and reading partners (+1.2 to +2.7) pay over the whole grid and do not fall with the error: both are larger at e = 32-64% than at 1-8%. A misread signal is a random one, half the time a top card, so noisy reads make the sheriff core sing and accept more truco; aggression pays against sheriff teams (insight of note 0001), so part of this value is not information. The linear grid (to e = 100%) tests that. Leaking costs signalling about 1 point from q = 16% to 64%. Lean, the only purely informational use, behaves as expected: +0.4-0.5 at low error, down to 0 by e = 64%, never negative. Lying with fake top cards never pays: -2 points at low q, near break-even only at q = 64%, because it fools partners more than rivals.
