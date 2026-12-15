# Poker AI techniques for truco bots

2026-12-14. A survey of the ML, RL and game-theory methods behind poker and other imperfect-information game AIs, ranked for this lab. It was written before notes 0029-0040, and the Outcome column records what those experiments found.

## Ranked recommendations

The bots were tuned against a fixed pool, so their hidden weakness is exploitability. Measure it first, then add the cheap game-theory fixes to the RL loop. A CFR blueprint was the biggest bet.

| Rank | Technique                                                                                                  | Expected payoff                                                                         | Effort   | Outcome                                                                                                                                                         |
| ---- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Hunter: an RL best response trained against the frozen champion                                            | The first exploitability number, plus new pool members                                  | 0.5 day  | Done (note 0029): a hunter won 67% against the champion. Pool climbing can raise it to 84-86% (notes 0033, 0034)                                                |
| 2    | Magnet-regularized self-play: a KL term toward the EMA weights (EMAgnet, Nash policy gradient, MMD, R-NaD) | Closes style gaps without hand-weighting the pool                                       | 1 day    | Done (notes 0036, 0037): keeps the pool gain and holds the hunter at 67% instead of 84%                                                                         |
| 3    | PSRO-style Nash weights for league and pool rivals                                                         | Replaces uniform rival sampling                                                         | 1 day    | Done (notes 0038, 0039): the mixture put 45% on one exploiter, and a hunter still won 84.9%                                                                     |
| 4    | Tabular MCCFR blueprint for the 1 v 1 mano, plus a partido-chance table by score                           | Exact exploitability inside the abstraction, a reference policy and a search rival      | 3-5 days | Done (note 0040): the coarse abstraction had 1.7M info sets and 600k iterations left rare hands near uniform (-21% over the pool). Needs function approximation |
| 5    | Depth-limited search with a blueprint rival and multi-valued leaves (Modicum, Pluribus)                    | Turns PIMC's canto answers from a loss into a gain (note 0006 blamed the rollout rival) | 2-3 days | Open                                                                                                                                                            |
| 6    | Safe opponent exploitation: confidence-gated, with a posterior over style archetypes                       | Large against humans, small against the pool                                            | 3-4 days | Open                                                                                                                                                            |
| 7    | AIVAT-style variance reduction in evals: subtract the critic's estimate of chance from each result         | Several times fewer partidos per verdict                                                | 1-2 days | Open                                                                                                                                                            |
| 8    | Expert iteration: distill PIMC's card play into a card head for the net                                    | About +1% from card play                                                                | 2 days   | Open                                                                                                                                                            |

Lower priority:

- ReBeL and Student of Games.
- Deep CFR, DREAM and NFSP.
- Learned world models (GO-MCTS, NashDreamer). The sim is exact and fast, so there is nothing to learn.
- Evolution strategies on the net's weights. Use CMA-ES or Bayesian optimization for RL hyperparameters instead.
- Hanabi-style learned signalling (Bayesian action decoder, other-play) for señas in team play.

Note 0040 moves Deep CFR and ReBeL up: equilibrium methods need function approximation in truco.

## Survey

| Family                                   | What it does                                                                                                    | Landmark systems                                                                                                     | Fit for truco here                                                                             |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Tabular CFR (CFR+, DCFR, MCCFR)          | Self-play regret minimization over every information set; the average strategy converges to Nash                | Cepheus; the Libratus and Pluribus blueprints                                                                        | Too many info sets even when coarse (note 0040)                                                |
| Abstraction                              | Groups similar hands so the table fits                                                                          | EHS and k-means buckets; Embedding CFR (2025) replaces hard clusters with soft embeddings                            | Truco has the 502 truco-rank patterns and tanto ready-made                                     |
| Depth-limited or subgame search          | Re-solves the rest of the game from current beliefs; leaf values let the rival pick among several continuations | DeepStack, Libratus, Pluribus, Modicum                                                                               | Addresses note 0006: the rollout rival is one fixed bot that folds to raises                   |
| Public-belief search with learned values | Searches public belief states with a value net trained by self-play                                             | ReBeL; Student of Games (GT-CFR)                                                                                     | A 1 v 1 mano's beliefs are two ranges over 9,880 hands. Feasible, but heavy for a browser move |
| Search without common knowledge          | Prunes high-order belief levels so search scales                                                                | Obscuro (Fog of War chess, 2025): won 97 of 100 games against humans and beat the top human 16-4 on a 6-core desktop | Shows that imperfect-information search can be cheap                                           |
| Regularized policy-gradient self-play    | An actor-critic plus a KL pull toward a reference or EMA policy, which converges instead of cycling             | R-NaD (DeepNash, Stratego); MMD; Nash policy gradient (2025); EMAgnet (2026, Riot)                                   | A few lines on top of `lab/rl.ts` (note 0036)                                                  |
| Population methods                       | Train best responses to a meta-Nash mixture of past policies                                                    | PSRO, NFSP, league training (AlphaStar)                                                                              | The lab already has a league and a round-robin matrix                                          |
| Neural regret methods                    | Neural nets approximate CFR's regrets                                                                           | Deep CFR, DREAM, ESCHER                                                                                              | The next step after note 0040                                                                  |
| Opponent modeling and safe exploitation  | A posterior over the rival's strategy, with a best response limited so losses stay bounded                      | Bayesian best response; restricted Nash response; full-MAP Dirichlet models (Ganzfried 2025); CS-RNR (2026)          | Pays against humans. Against the fixed pool, memory added nothing (note 0021)                  |
| Learned world models                     | Plan with a learned simulator                                                                                   | GO-MCTS (transformer, Hearts and Skat); NashDreamer (2026)                                                           | Not needed                                                                                     |
| Evaluation                               | Exploitability bounds and variance reduction                                                                    | Local best response; approximate exploitability via an RL best response; AIVAT                                       | Hunters are in the lab now (note 0029). AIVAT is not                                           |

Truco-specific prior work is thin. A Brazilian truco PPO bot (TabNews, 2026) independently found what notes 0021 and 0022 found:

- An opponent-memory module added 0 to 3 points.
- Training against bots with randomized habits added 6 to 8 points.
- A hunter network still beat it about 60% of the time.

Earlier academic truco work (UFSM, BRACIS 2021) used case-based reasoning for bluffing. No published CFR or equilibrium solver for Argentine truco turned up.

## Sources

Opened and read:

- [Nash policy gradient (2025)](https://arxiv.org/html/2510.18183v1)
- [EMAgnet (2026)](https://arxiv.org/pdf/2606.23995)
- [NashDreamer (2026)](https://arxiv.org/pdf/2609.01549)
- [Obscuro / KLUSS, Zhang and Sandholm (ICLR 2026)](https://arxiv.org/pdf/2506.01242)
- [GO-MCTS, Rebstock et al. (2024)](https://arxiv.org/pdf/2404.13150)
- [Embedding CFR (2025)](https://arxiv.org/pdf/2511.12083)
- [CS-RNR, Li and Huang (2026)](https://www.alphaxiv.org/abs/2607.28520)
- [Consistent opponent modeling, Ganzfried (2025)](https://arxiv.org/pdf/2508.17671v6)
- [Valet card-game testbed (2026)](https://arxiv.org/html/2603.03252)
- [Truco PPO bot with opponent memory (TabNews, 2026)](https://www.tabnews.com.br/rfoel/dei-memoria-a-uma-rede-neural-de-truco-para-ela-ler-o-adversario-ela-ficou-mais-forte-por-outro-motivo)
- [Case-based reasoning for deceptive truco play (BRACIS 2021)](https://sol.sbc.org.br/index.php/bracis/article/view/19039)
- [Truco-RL](https://github.com/bauti-defi/Truco-RL)

Background, not reopened:

- [ReBeL](https://arxiv.org/pdf/2007.13544)
- [Student of Games](https://arxiv.org/pdf/2112.03178)
- [DeepNash / R-NaD](https://arxiv.org/pdf/2206.15378v1.pdf)
- [DREAM](https://arxiv.org/pdf/2006.10410)
- [Approximate exploitability](https://arxiv.org/abs/2004.09677)
- [Bayesian opponent exploitation](https://arxiv.org/pdf/1603.03491)
