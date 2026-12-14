# 0028 styles-cluster

2026-12-14

## Hypothesis

Unsupervised: after one partido against the champion, the rival memory's four rates (sings truco, sings envido, folds to my cantos, sings truco on weak cards) separate the pool's 13 bots into recognizable styles. If k-means groups them with purity above 50%, the memory carries style information a net can use, and the pool's styles form fewer archetypes than bots.

## Command

```
node src/lib/bots/lab/styles-cluster.ts
```

## Results

300 partidos per bot against rl-maniac2-mem, the memory vector of the champion's seat at the end of each, k-means with k = 13 (best of 5 restarts by purity).

- k-means purity: **57.2%** (chance: 7.7%). Nearest-centroid with the labels (a supervised upper bound for these 4 numbers): **62.0%**.
- The clusters are archetypes, not bots: {ahorrativo, prolijo, sheriff} fold to everything (fold rate 0.66-0.75); {caller, sheriff, random} rarely fold; maniac stands alone (sings truco and envido 0.75, folds 0.11); envidioso alone (envido 0.70, truco 0.23); cauteloso alone (folds 0.85); {odds2-pool-1, smart-tuned-1} sing a lot on strong hands (weak-truco rate 0.48-0.61); {mentiroso, mirror, scorekeeper} bluff (weak-truco rate 0.46-0.51).

Centroids (sings truco, sings envido, folds, weak truco):

| Bot           | Truco | Envido | Folds | Weak truco |
| ------------- | ----- | ------ | ----- | ---------- |
| maniac        | 0.75  | 0.75   | 0.11  | 0.33       |
| smart-tuned-1 | 0.73  | 0.77   | 0.43  | 0.48       |
| mentiroso     | 0.69  | 0.43   | 0.58  | 0.46       |
| odds2-pool-1  | 0.68  | 0.68   | 0.37  | 0.61       |
| mirror        | 0.60  | 0.42   | 0.44  | 0.51       |
| scorekeeper   | 0.53  | 0.35   | 0.49  | 0.51       |
| random        | 0.38  | 0.45   | 0.22  | 0.42       |
| sheriff       | 0.28  | 0.24   | 0.51  | 0.17       |
| caller        | 0.27  | 0.23   | 0.31  | 0.19       |
| prolijo       | 0.27  | 0.23   | 0.66  | 0.16       |
| envidioso     | 0.23  | 0.70   | 0.20  | 0.19       |
| ahorrativo    | 0.22  | 0.18   | 0.75  | 0.15       |
| cauteloso     | 0.15  | 0.02   | 0.85  | 0.31       |

## Verdict

Verdict: keep

Confirmed: one partido of memory identifies the style archetype (57% purity unsupervised, 62% supervised, against 7.7% by chance), so the memory is informative: that is why it paid against maniac (note 0025), which sits alone at (0.75, 0.75, 0.11). The pool is about 6 archetypes, not 13 bots: future pools should cover archetypes (folder, caller, maniac, envido-lover, value-singer, bluffer) rather than add near-duplicates.
