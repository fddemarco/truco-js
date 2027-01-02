# Small Networks and Exact Counterfactuals: Reinforcement Learning for Argentine Truco, and Where It Stops

**Authors:** _to be completed before submission_

**Preprint, 30 December 2026**

## Abstract

Argentine truco is a trick-taking card game with two interleaved betting systems, played one against one or between teams of two or three whose members cannot see each other's cards.
It combines hidden information, bluffing, cooperation through a public and leaky signalling channel, and a payoff that is the result of a long match and not of a hand.
We describe a complete programme of work on agents for this game, from hand-written rules to neural policies, carried out on four CPU cores and constrained to agents small enough to run in a web browser.
Our final agents are residual networks with two hidden layers and 13,000 to 130,000 parameters that decide in 0.02 to 0.04 ms (95th percentile) without search.
They are trained by an all-action policy gradient in which every legal move of a sampled decision is played out on the true deal with common random numbers, and valued by the probability of winning the match from the resulting score against the opponent at hand.
Against opponents excluded from training, but mostly of the same rule-based family, they win 88% to 92% of matches in all five settings we study.
Ablations attribute the largest gains to letting the network choose its own cards, to pricing decisions against the actual opponent, and to the quality of the opponent population; network size, learned memory of the opponent, and search contributed little or nothing.
We then document a plateau.
In three against three, two million further matches gave no measurable gain on held-out opponents.
The agent at that plateau is nevertheless highly exploitable: copies of it trained for 24 minutes against it alone win 72.6% to 73.8% of matches in three independent runs, while losing to simple rule-based teams.
Making the agent sample its moves instead of choosing the most probable one does not help.
The exploit is concentrated in one decision: the agent folds too easily when its envido is raised to the highest bet, a situation that its rule-based opponents almost never create. A simple rule for that decision takes it from 26.9% to 65.7% against its exploiter and does not register in our standard evaluation, but a new best response then wins 70.1% by raising to lower bets. Three rounds of training against such attackers reduce the win rate of a fresh one to 60.1% at no measurable cost elsewhere, an improvement that held-out opponents do not show either.
We conclude that the plateau is, in large part, one of the objective and of the yardstick: training and evaluation both average over a fixed population made mostly of rule-based agents, which is nearly saturated and does not reward being hard to exploit.
We report negative results in full, state the limits of our evidence, and list the experiments that would tell the remaining explanations apart.

**Keywords:** imperfect-information games, team games, policy gradient, opponent populations, exploitability, truco

## Contents

1. [Introduction](#1-introduction)
2. [The game](#2-the-game)
3. [Related work](#3-related-work)
4. [Evaluation protocol](#4-evaluation-protocol)
5. [Agents before the current networks](#5-agents-before-the-current-networks)
6. [The network](#6-the-network)
7. [Training](#7-training)
8. [Results: one against one](#8-results-one-against-one)
9. [Results: teams](#9-results-teams)
10. [Coordination and signals](#10-coordination-and-signals)
11. [The plateau](#11-the-plateau)
12. [Exploitability and determinism](#12-exploitability-and-determinism)
13. [Evidence from human play](#13-evidence-from-human-play)
14. [Discussion: what the wall is made of](#14-discussion-what-the-wall-is-made-of)
15. [Limitations](#15-limitations)
16. [Conclusions and future work](#16-conclusions-and-future-work)
17. [Reproducibility and statements](#17-reproducibility-and-statements)

[References](#references) · [Appendix A: hyperparameters](#appendix-a-hyperparameters) · [Appendix B: opponents](#appendix-b-opponents) · [Appendix C: index of experiments](#appendix-c-index-of-experiments)

## 1. Introduction

Progress in games of imperfect information has been measured mostly on poker, and to a lesser extent on Stratego and on Chinese climbing games such as DouDizhu.
Argentine truco is played by millions of people and has received little attention, although it combines properties that those games show separately:

- **Two coupled bets.** The _envido_ is a bet on a property of the hand that is fixed at the deal. The _truco_ is a bet on the outcome of the tricks. The first reveals information that matters to the second.
- **Teams without shared information.** In the versions for four and six players, partners win and lose together but do not see each other's cards.
- **A legal, public and noisy signalling channel.** Partners may exchange a fixed vocabulary of facial signs, the _signals_, which opponents may intercept.
- **A payoff at the level of the match.** A match is played to 30 points over many hands, and one bet, the _falta envido_, can decide it at once.

We set out to build the strongest agents we could under two practical constraints.
The agents must run on the player's own device, inside a web page, with no perceptible delay.
All training must run on one machine with four CPU cores and no accelerator.

This paper reports what we did, including what failed.
Its contributions are:

1. **A training method** suited to games with short hands and long matches (Section 7). Each sampled decision is evaluated by playing out _all_ legal moves on the real deal, and each outcome is priced by an empirical match-winning probability that depends on the opponent.
2. **Agents and ablations** in one against one, two against two and three against three (Sections 8 and 9), with small networks that beat every earlier agent of ours by a wide margin.
3. **A study of coordination** that separates the value of seeing partners' cards, of signalling, and of search (Section 10).
4. **An account of a plateau** (Sections 11, 12 and 14): how it shows, which remedies did not move it, how exploitable the resulting agent is and through which bet, and which explanations the evidence supports.

Two further sections bound these claims: what six human victories show (Section 13), and the limitations of the evidence (Section 15).

## 2. The game

### 2.1 Rules

We describe the variant studied, without the optional _flor_ bonus. We gloss Spanish terms once and use them afterwards, since they have no exact equivalents.

- **Deck and deal.** 40 Spanish cards. Each player gets three. The 40 cards fall into 14 strength classes for trick play, in an order unrelated to their face value.
- **Players.** Two (1 v 1), four (2 v 2) or six (3 v 3), with the teams seated alternately.
- **Hand and round.** A _hand_ (hand) is the best of three _rounds_ (tricks). The word _hand_ also names the player who leads the hand, who wins ties. A tied round is a _tie_.
- **Match.** The _match_ (match) is played to 30 points. The first 15 are the _lower_half_ and the last 15 the _upper_half_.
- **Truco.** At their turn a player may raise the value of the hand from 1 to 2 (_truco_), 3 (_retruco_) or 4 (_vale cuatro_). The opponents accept (_quiero_), decline (_no quiero_) or raise. Declining gives the hand to the caller at the previous value.
- **Envido.** Before the second round, players may bet on the _tally_: 20 plus the values of two cards of one suit, or the highest single card, from 0 to 33. The bets are _envido_ (2 points), _real envido_ (3) and _falta envido_, and they can be raised in sequence.
- **Falta envido.** If both teams are in the lower half, its winner wins the match. Otherwise it is worth the points that the leader still needs.
- **Deck.** A player may concede the hand.
- **Signals.** With partners, a player may show an official sign for some strong cards and for a good tally. A player notices the signs of those seated opposite, opponents included.

### 2.2 Formalization

A match is a finite, stochastic, zero-sum game between two teams $T_0$ and $T_1$ with imperfect information.
Let $h$ be a history, $i(h)$ the player to act and $s = I(h)$ that player's information state: their own cards, the public actions, the score and the signals they noticed.
A policy $\pi(a \mid s)$ gives a distribution over legal moves.
The utility of team $T$ is 1 if it wins the match and 0 otherwise.

In 1 v 1 this is a two-player zero-sum game, so a Nash equilibrium guarantees its value against any opponent.
With partners who hold private information, the team as a whole does not have perfect recall, and an equilibrium of independent policies need not be the best a team can do.
We do not claim any equilibrium guarantee for our agents.

We study two informational settings with partners:

- **Signals:** each player sees only their own cards and the signals they notice. This is the game that people play.
- **Shared:** each player also sees their partners' cards. This models one person who controls a whole team. It has strictly more information than the signals setting, although a trained agent need not make the most of it.

### 2.3 Simulator

The rules follow a written specification that the project keeps as its reference.
The reference engine is in Python. The training simulator is a second implementation in TypeScript with integer actions and preallocated arrays, checked by replaying recorded games of the first.
Signals are simulated as follows: a partner seated opposite notices each one with probability 0.8, an opponent with probability 0.15, none is misread, and a player makes at most three per turn.

## 3. Related work

**Regret minimization and search.** Counterfactual regret minimization (CFR) [1] and its Monte Carlo variant [2] underlie most strong poker agents. Deep CFR [3] replaces tables with networks. ReBeL [4] combines self-play reinforcement learning with search over public belief states. Student of Games [5] unifies such search across perfect and imperfect information.

**Policy gradients and self-play.** Neural fictitious self-play [6] approximates equilibrium by averaging best responses. Policy-space response oracles [7] generalize it to populations of policies. DeepNash [8] reached expert human level in Stratego with regularized Nash dynamics and no search. Magnetic mirror descent [9] adds a proximal and a regularizing KL term to the policy update, and later work studies such updates and search together [10]. Rudolph et al. [11] compared these families under exact exploitability and found that generic policy-gradient methods were competitive with more specialised ones. Our update belongs to this last group. Unlike it, we train mostly against a fixed population, and so inherit none of its convergence arguments.

**Card games with privileged training.** DouZero [12] masters DouDizhu with Monte Carlo returns and an action-encoding network. PerfectDou [13] shows the value of giving the critic, but not the policy, perfect information. Our counterfactual rollouts use the hidden cards in the same spirit: they enter the training signal, never the policy's input. AlphaHoldem [14] trains an end-to-end poker agent against a pool of its best earlier versions.

**Measuring exploitability.** Exact best responses are infeasible in large games. Approximate best responses trained by reinforcement learning give a lower bound [15]. Section 12 uses this approach. AlphaExploitem [16] studies agents that adapt to exploit an opponent.

**Truco.** Published work is scarce. Vargas et al. [17] applied case-based reasoning to records of 147 human 1 v 1 matches (3,195 hands). An undergraduate thesis on the Goiás variant, 2 v 2, combined self-play PPO with search and reports local-best-response exploitability [18]. An open model for 1 v 1 uses self-play Deep CFR [19]. Rules differ between regional variants, so the results cannot be compared directly. We found no public corpus of Argentine truco with partners.

## 4. Evaluation protocol

### 4.1 Duplicate matches

The luck of the deal dominates single matches.
Every comparison therefore uses _duplicate pairs_: two matches with the same sequence of deals and the teams swapped.
For $n$ pairs with mean score $`x_j \in \{0, \tfrac12, 1\}`$ we report $\bar x$ and a 95% interval of $`\pm 1.96\,\hat\sigma / \sqrt n`$, with $\hat\sigma$ computed over pairs.
Two agents are compared against a common opponent on the same deals, and the interval is that of the paired difference.

### 4.2 Metrics

- **Pool:** mean percentage of matches won over the opponents used in training.
- **Held-out:** the same over opponents excluded from training. Most are new combinations of known styles and teamwork layers (Appendix B), so this measures generalisation _within a family_ of opponents and not to unfamiliar strategies.
- **Head to head (H2H):** percentage won against the previous champion. 50% is parity.
- **Exploitability (lower bound):** percentage that a policy trained only against the frozen agent wins against it.

A _champion_ is the agent in use in one setting.
A candidate for a team setting is normally promoted if it wins at least 55% head to head and gains at least one point on held-out opponents, on deals that neither training nor selection used.
A few promotions departed from this rule, and we say so where it matters.

### 4.3 What the intervals do not cover

The intervals measure the noise of the deals.
They do not cover the variance between training runs: **most configurations were trained once**, because of their cost. Where we repeated a run with other seeds, we say so.
A difference of one or two points between two configurations should be read as suggestive.
Opponent lists also changed over time, and each setting has its own, so absolute percentages are comparable only within a table or where stated, and never between settings.

## 5. Agents before the current networks

We summarise these in the order in which they were built, since each stage supplied opponents to the next.
Four-digit numbers refer to the experiment notes (Appendix C).

**Rule-based agents.** The first agents compared the strength of the hand with thresholds. Parameters that count rounds and choose the cheapest winning card were worth 7% of matches over raw thresholds (0003). Replacing thresholds with tables of winning probabilities added 1.3% once both were tuned (0004). A family of _styles_ followed, such as the caller who accepts everything or the bluffer. They remain our main opponents.

**Determinized search.** Sampling hidden cards and playing them out gained 1.4% over the pool when limited to choosing cards, and lost when used to answer bets (0005, 0006). Returns stopped between 128 and 512 samples (0007, 0008).

**Tabular regret minimization.** Monte Carlo CFR with 1.7 million abstract information sets was still far from convergence after 600,000 iterations, and lost 21.1% over the pool against the champion of that date (0040). Longer runs and coarser abstractions were not tried.

**Early reinforcement learning.** A 32-unit actor-critic that chose _bets_, while a rule chose the cards, went from 41% to 76.5% over the pool in eight million hands of self-play (0015). The step that made it the best agent was training on whole matches, rewarded by their result and started from random scores (0022).

**Best responses as a tool.** From this stage on we trained _hunters_, policies whose only opponent is a frozen agent. They showed that gains over a pool can hide large weaknesses. One modification gained 1.3% over the pool while the hunter's win rate rose from 67% to 86% (0029, 0033). A hand-written agent that calls falta envido at every chance, and is weak otherwise, won 90% against a champion that had passed all pool tests. We later stopped requiring hunters for promotion, because they took about 23 of the 35 minutes of each improvement cycle. Section 14 reconsiders that decision.

**Table 1.** Elo ratings in 1 v 1 from a round robin of 39 agents, 500 duplicate pairs per matchup, anchored at 1000 for uniformly random play. Selected rows.

| Agent                   | Kind                                |  Elo |   ± |
| ----------------------- | ----------------------------------- | ---: | --: |
| `deep-32-long`          | current network, champion           | 1754 |   6 |
| `deep-64-gru`           | current network with learned memory | 1754 |   6 |
| `rl-falta-lover-clutch` | network for bets, rule for cards    | 1548 |   4 |
| `pimc-cards`            | determinized search for cards       | 1510 |   8 |
| `odds-tuned-1`          | tuned probability tables            | 1441 |   4 |
| `threshold-tuned-1`     | tuned thresholds                    | 1399 |   4 |
| `random`                | uniform over legal moves            | 1000 |   5 |

A single rating describes this field imperfectly. Predicted win rates are off by 7.4 points on average, and by far more for specialists, which is evidence of non-transitive play.

## 6. The network

### 6.1 Architecture

The policy is a feed-forward network with one residual connection:

```math
h_1 = \mathrm{ReLU}(W_1 x + b_1), \qquad h_2 = h_1 + \mathrm{ReLU}(W_2 h_1 + b_2), \qquad \pi(\cdot \mid s) = \mathrm{softmax}_{\mathcal{A}(s)}(W_p h_2 + b_p)
```

where the softmax runs over the legal moves $\mathcal{A}(s)$.
There is no value head, recurrence or attention in the deployed agents.

**Table 2.** Deployed networks. Weights are stored in 8 bits.

| Setting        | Inputs | Hidden units | Parameters |
| -------------- | -----: | -----------: | ---------: |
| 1 v 1          |    370 |       2 × 32 |     13,258 |
| Teams, signals |    750 |      2 × 128 |    113,930 |
| Teams, shared  |    877 |      2 × 128 |    130,186 |

The input is sparse, so only the active columns of $W_1$ are added.
A decision takes about 0.02 to 0.04 ms at the 95th percentile on one core.

### 6.2 Inputs

- **Private:** own cards by strength class, and the tally.
- **Cards played:** one-hot by round, seat and strength class.
- **Bets:** every call by round and seat, the pending bet, and the tallies announced.
- **Score:** the points that each team lacks.
- **Signals noticed,** by seat.
- **Summaries:** about 50 hand-made features, such as who is winning the round.
- **Opponent habits:** 14 statistics of the opposing team in earlier hands of the match, such as how often it calls or folds. Some decay by a factor of 0.6 per hand.
- **Shared setting only:** partners' cards and tallies, and nine team summaries.

In 1 v 1 the inputs also include probabilities from precomputed tables. Adding their equivalent for teams did not help (Section 9.4).

### 6.3 Moves

There are ten outputs: play one of three cards, ordered by strength; envido; real envido; falta envido; truco or its next raise; accept; decline; and concede the hand.
Two masks encode rules of thumb. Team networks never concede the hand, and no network declines a bet when declining alone loses the match.
Signals are not outputs. A fixed rule shows the official sign, always truthfully, as soon as it is allowed.

At play time the agent takes the most probable move. During training it samples.

## 7. Training

### 7.1 Overview

Training has an optional imitation phase and a reinforcement phase.
In the first, the network minimises cross-entropy with an earlier agent's moves over 16,000 matches, with 10% of moves random to widen coverage.
Later generations start from the previous network instead.
In the second, the learner plays whole matches against opponents drawn from a population, and updates its policy every few hundred matches.

### 7.2 Counterfactual value of a decision

For a random half of the learner's decisions, we copy the full game state, including the hidden cards, and play the hand to its end once for _every_ legal move.
All copies share the same random numbers.
Each seat continues with its own agent, and the learner's seats with the greedy policy.

A finished hand leaves a score $z = (z_{us}, z_{them})$ and a next hand $m$.
Its value is the probability of winning the match from there against the current opponent $o$:

```math
q(a) = W_o\big(z(a), m(a)\big), \qquad g(a) = q(a) - \frac{1}{|\mathcal{A}(s)|}\sum_{b \in \mathcal{A}(s)} q(b)
```

$W_o$ is a table estimated from the distribution of points per hand that the learner and $o$ produce when they play each other. It is measured for each opponent and re-estimated every 12 to 15 minutes of training.

Three properties motivate this estimator:

- **It removes most of the variance of the deal.** Moves are compared on identical cards, so what is common to them cancels.
- **It uses hidden information without leaking it.** The state $h$ was reached by actual play, so it is a sample from the distribution of states given $s$ and the opponents met. Averaged over visits, $q(a)$ estimates the value of $a$ at the information state under the rollout policies. The policy never receives $h$.
- **It shortens the horizon.** $W_o$ replaces the rest of the match, so the credit of a decision does not pass through later hands.

The estimator is biased in two known ways.
First, the learner's continuation is greedy while its behaviour in training is sampled. The move is thus valued for the agent that is deployed, but in states that a different policy reaches.
Second, $W_o$ is a finite estimate that lags behind the policy.
Both could matter most for the envido, where a raise is rare in most of the population and one falta envido can decide a match (Section 12). We have not measured either effect.

### 7.3 Policy update

Let $\pi_{old}$ be the policy that collected the batch and $\sigma$ the root mean square of the gains in it.
For each evaluated decision we minimise

```math
\mathcal{L}(s) = -\frac{1}{\sigma}\sum_{a} \pi(a \mid s)\, g(a) \;-\; \beta\, \mathcal{H}\big(\pi(\cdot \mid s)\big) \;+\; \lambda\, \mathrm{KL}\big(\pi(\cdot \mid s)\,\|\,\pi_{old}(\cdot \mid s)\big)
```

with $\beta = 0.01$ and $\lambda = 1$.
The first term is an all-action policy gradient, which needs no importance weights.
The last is the proximal term of mirror descent [9].
We make three passes over each batch in four minibatches, using Adam.
The weights that are evaluated and deployed are an exponential moving average, with decay 0.99, of those being trained.

### 7.4 Opponents

- **Population.** Rule-based teams of about ten styles, earlier networks and a search agent, drawn uniformly (Appendix B).
- **Self-play.** 20% of matches.
- **Strange partners.** In the signals setting, 10% of matches give some of the learner's seats to a rule-based agent.
- **No signals.** 15% of matches forbid them.
- **Starting scores.** 30% of matches start from a random score.

### 7.5 Optional risk terms

Two optional penalties were studied for falta envido.
The first charges the learner $c \cdot d/33$ of a match when it loses an accepted falta with a tally $d$ points lower. The second charges $\rho (\Delta W)^2$ for any swing in the winning probability.

### 7.6 Cost

A long run in 3 v 3 is 1.5 million matches in about 2 hours and 17 minutes on four threads of a 2.1 GHz server processor.

## 8. Results: one against one

### 8.1 What the network sees and decides

The previous generation read hand-made summaries and chose only bets.
We compared it with networks that see the cards, under equal training time of 15 minutes (0105).

![Gain over the old champion on held-out opponents, by architecture. The old network gains 5.4 points; networks that see the cards gain 20 to 30.](figures/ablation.svg)

**Figure 1.** Gain in matches won over the previous champion, on held-out opponents, after 15 minutes of training. 500 duplicate pairs per opponent; bars show 95% intervals over deals. One run each.

**Table 3.** The same comparison, with the training pool.

| Configuration                                         |   Pool gain | Held-out gain |
| ----------------------------------------------------- | ----------: | ------------: |
| Old network, same training                            |  +3.6 ± 0.6 |    +5.4 ± 0.9 |
| Sees the cards, a rule picks which to play, 128 units |  +5.9 ± 0.7 |   +20.4 ± 1.2 |
| Sees and picks the cards, 128 units                   |  +9.7 ± 0.7 |   +24.3 ± 1.1 |
| … plus average of encoded past hands                  | +10.3 ± 0.7 |   +24.7 ± 1.1 |
| … plus GRU over past hands                            | +10.2 ± 0.7 |   +23.1 ± 1.2 |
| Sees and picks the cards, 32 units                    | +10.7 ± 0.8 |   +27.7 ± 1.1 |
| Learns the value of each move, 128 units              |  +8.4 ± 0.8 |   +29.8 ± 1.0 |

Seeing the cards accounts for most of the held-out gain, and choosing them for a further 4 points.
In this time, 32 units did as well as 128. Learned memory of the opponent did not help on opponents that were not in training.

### 8.2 Reward

**Table 4.** Effect of the training signal at the previous architecture. Gain over the champion of that date at the training check.

| Signal                                                          |       Gain | Note |
| --------------------------------------------------------------- | ---------: | ---- |
| Change in winning probability per hand                          | +0.0 ± 0.4 | 0085 |
| Every legal move played out, priced as if between equals        | +0.9 ± 0.5 | 0086 |
| Every legal move played out, priced against the actual opponent | +3.4 ± 0.3 | 0087 |

On fresh deals, a version of the last, with the mask of Section 6.3, gained 2.0 ± 0.2 points (0091).
Pricing matters because the value of a point depends on the opponent: from 10–10, the champion of that date won 50% against itself and 86% against the weakest style measured.

### 8.3 Longer training and memory

**Table 5.** Longer runs on fresh deals, 1,000 duplicate pairs per opponent (0110).

| Agent          | Training              |  Pool | Held-out | Against the old champion |
| -------------- | --------------------- | ----: | -------: | -----------------------: |
| `deep-32`      | 15 min                | 93.0% |    84.7% |                    85.9% |
| `deep-32-long` | 40 min, 2.5 M matches | 94.7% |    89.1% |                    90.8% |
| `deep-64-gru`  | 55 min, 1.1 M matches | 96.2% |    86.3% |                    92.3% |

The recurrent agent is better against the opponents it trained with and worse against new ones.
We read this as recognising the members of the pool more than reading a style.
Between them, it wins 48.1% ± 1.2. The simpler network was deployed.
In its run, the checks stopped rising after about 20 of 40 minutes (0108).

### 8.4 Search on top of the network

Sampling hidden cards consistent with the play so far, and using the network in every seat of the rollouts, gave +0.4 ± 0.5 points at about 280 times the time per decision (0106), and +0.1 ± 0.8 with a larger budget (0107).

## 9. Results: teams

### 9.1 First networks and the quality of opponents

The first team networks beat the best rule-based team by 33.3 ± 1.3 points on held-out opponents in 2 v 2 and by 32.5 ± 1.5 in 3 v 3 (0119, 0120).
They also learned a mistake from their opponents.
The rule-based teams folded hands in which their card on the table was already winning.
The networks learned to call truco in lost positions, 7.7 times per 100 hands in 2 v 2 and 8.7 in 3 v 3.
When that single error was mended in one opponent, the 2 v 2 network's win rate against it fell from 91.7% to 81.7% (0123).
Retraining against corrected opponents reduced such calls to between 0.1 and 0.6 per 100 hands.

Similarly, the rule-based teams accepted falta envido as if it were worth two points, and the networks learned to call it with nothing.
Adding a copy of every opponent that accepts falta envido only with a tally that wins 90% of the time reduced this and gave 64.5% head to head in 2 v 2 and 59.6% in 3 v 3, although held-out win rates did not rise (0149–0156).

Both cases show the same mechanism: **an error shared by the population becomes a strategy of the learner**, and an evaluation over the same population reports it as strength.

### 9.2 Successive generations

**Table 6.** Main steps of the team agents. Gains are over the agent that each replaced or was compared with, on fresh deals. One run each.

| Step                                                 | Setting       | Held-out gain |   H2H | Note |
| ---------------------------------------------------- | ------------- | ------------: | ----: | ---- |
| Corrected opponents                                  | 2 v 2 shared  |   +13.4 ± 1.6 | 68.8% | 0131 |
|                                                      | 3 v 3 shared  |   +20.0 ± 1.6 | 76.8% | 0129 |
|                                                      | 2 v 2 signals |    +2.2 ± 1.0 | 59.1% | 0130 |
|                                                      | 3 v 3 signals |    +3.5 ± 1.0 | 58.2% | 0128 |
| Earlier networks and search in the pool, 3 M matches | 3 v 3 shared  |    +8.4 ± 0.9 | 85.0% | 0133 |
|                                                      | 3 v 3 signals |    +3.7 ± 0.7 | 73.6% | 0135 |
|                                                      | 2 v 2 shared  |    +3.6 ± 0.7 | 68.0% | 0137 |
|                                                      | 2 v 2 signals |    +3.5 ± 0.7 | 70.8% | 0139 |
| Opponents that read falta envido                     | 2 v 2 signals |    −0.1 ± 0.6 | 64.5% | 0152 |
|                                                      | 3 v 3 signals |    −1.4 ± 0.6 | 59.6% | 0155 |
| 128 units, uniform draw of opponents                 | 2 v 2 signals |    +2.2 ± 0.5 | 55.5% | 0171 |
|                                                      | 3 v 3 signals |    +1.9 ± 0.5 | 56.5% | 0178 |

The three steps that changed the _opponents_ gave the largest gains, held out or head to head. The step with earlier networks also changed the number of evaluated decisions and the length of training, so its effect cannot be assigned to one cause.

**Table 7.** Champions studied in this paper, as of the morning of 30 December 2026. Each row has its own opponents, so rows are not comparable with each other.

| Setting       |  Pool | Held-out | Note |
| ------------- | ----: | -------: | ---- |
| 1 v 1         | 94.7% |    89.1% | 0110 |
| 2 v 2 signals | 92.8% |    90.1% | 0171 |
| 3 v 3 signals | 91.4% |    88.6% | 0206 |
| 2 v 2 shared  | 93.9% |    87.8% | 0200 |
| 3 v 3 shared  | 94.4% |    91.8% | 0212 |

### 9.3 Mixture and width

Two properties of the training were compared with three seeds each: how opponents are drawn, and the width of the network.
All runs lasted 300,000 matches and used the same opponents.
In the _uniform_ mix, opponents are drawn evenly and 20% of matches are self-play.
In the _hard_ mix, opponents that win more are drawn more often and 40% are self-play.

**Table 8.** Mixture and width in 3 v 3 signals. Differences from the same reference agent (`team-signals-full-table-3`) on the same deals, 700 duplicate pairs per opponent. One value per seed; intervals per run are ± 0.5 to 0.7 for the two gains (0165–0167, 0223–0229).

| Units | Mix     |          Pool gain |      Held-out gain |                H2H | Mean held-out |
| ----: | ------- | -----------------: | -----------------: | -----------------: | ------------: |
|   128 | Uniform | +0.4 / +1.1 / +0.9 | +0.2 / +1.2 / +0.9 | 55.3 / 53.9 / 52.5 |          +0.8 |
|   128 | Hard    | −2.7 / −1.5 / −2.2 | −2.7 / −1.8 / −1.7 | 56.2 / 58.4 / 55.9 |          −2.1 |
|    32 | Uniform | +1.2 / +0.9 / +1.5 | +1.1 / +1.0 / +1.5 | 53.4 / 53.4 / 51.5 |          +1.2 |

- **The mixture matters, and it is a trade.** In every seed the uniform mix is better against the population, by about 3 points held-out, and the hard mix is better head to head, by about 3 points on average.
- **Width does not matter at this length.** The 32-unit networks do as well as the 128-unit ones against the population and are about one point behind head to head, which is within the spread between seeds. Each width started from an earlier network of its own size with the same previous training, so the comparison is fair in budget but not a comparison from scratch.
- **Seeds matter at this scale.** Held-out gains of the same configuration differ by up to one point. Our single-run differences of one point or less elsewhere in this paper should not be interpreted.

Prolonging the 128-unit uniform run gave the last two rows of Table 6. Those gains should be credited to the mixture and the longer training, and not to width.

Giving the search agent four places in the pool instead of one gained 4.7 ± 2.1 points against it and lost 1.4 ± 0.5 on held-out opponents (0157–0160).
Removing it for 1.5 million matches cost 7.8 ± 2.2 points against it (0199), and 27 minutes with it back in the pool recovered them (0203, 0204).
At this size and budget, the networks trade performance between kinds of opponent, and forget those they no longer meet.

### 9.4 Changes that gave little or nothing

**Table 9.** Negative and neutral results with teams.

| Change                                               | Outcome                                                                                                | Note       |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------- |
| Winning probabilities per format as inputs           | 0.0 ± 0.6 (2 v 2) and −0.9 ± 0.6 (3 v 3) held-out                                                      | unnumbered |
| Memory of how opponents answered each bet            | −0.1 ± 0.3 over nine teams                                                                             | 0192       |
| Showing every good card by signal, not only the best | 50.3% H2H                                                                                              | 0195       |
| Penalty on swings of winning probability             | almost no change in play                                                                               | 0189       |
| Penalty on lost falta envido, $c = 0.3$              | about 70% fewer with a poor tally; 45.6% ± 1.3 against its twin                                        | 0188       |
| The same, $c = 0.1$                                  | 22% to 36% fewer; 49.2% ± 1.2                                                                          | 0191       |
| Search over 16 deals at play time, 3 v 3             | 57.7% ± 2.6 against itself without search; no gain against three rule-based teams and the search agent | unnumbered |

**Distillation.** A 32-unit network trained for two minutes to imitate a 128-unit one kept +1.9 of its +2.2 points on held-out opponents in 2 v 2, and +1.8 of +1.9 in 3 v 3, but less than half of its head-to-head advantage (0173–0178).
Held-out opponents therefore do not separate two agents that head-to-head play does separate.

## 10. Coordination and signals

Before training networks for teams we measured what coordination is worth, using rule-based agents and bounds.

- **Coordination matters, and most of it is card play.** A partner-aware rule-based team wins 10% to 13% more matches than the same team without it (0041–0046). Nearly all of this comes from not spending a high card when a partner is already winning the round.
- **Signals between rule-based agents are worth about 1.4 points,** and only when answering a bluffer.
- **Allowing signals outside one's turn** let rule-based teams close most of the gap to an oracle that sees all its partners' cards: 88% in 3 v 3 (0060). In 2 v 2 they passed it (107%, 0058), which shows that the oracle was miscalibrated and not a true bound.
- **A joint planner** that searches with all of the team's cards gains 18 to 19 points over uncoordinated play. The same search without the partners' cards gets about 85% of that. Under equal search, sharing every card is worth about 3 points (0061, 0062).
- **Leaks.** If opponents notice every signal, never signalling is better by 1.4 points (2 v 2) and 1.8 (3 v 3). At the leak assumed here, 15%, the cost is within noise (0044).

For the networks, the picture is different in size.
The 3 v 3 signals champion loses only 2 to 3 points when it makes no signals at all.
Yet against the shared champion of that date it won 28.4% ± 1.2 of matches in 3 v 3, and 38.6% ± 1.2 in 2 v 2 (2,000 pairs each).
This gap is not a clean measure of the value of information either. Section 11 shows that a signals agent reached 49.4% against that same shared agent by finding a weakness specific to it, and that its successor closed the weakness. The gap mixes information with the flaws of two particular agents.

We asked whether the network could infer partners' cards better than it does.
A separate small network was trained to guess the strongest card that a partner still holds, from 3,600 matches, and tested on 1,200.

**Table 10.** Error when guessing a partner's strongest remaining card, in nats (lower is better).

| Information used         | Against a rule-based team | Against itself |
| ------------------------ | ------------------------: | -------------: |
| Cards already out        |                      2.33 |           2.35 |
| … and signals noticed    |                      1.95 |           2.03 |
| … and every play and bet |                      1.87 |           1.96 |

Play and bets lower the error by only 3% to 4% beyond the signals.
The policy already receives all of these inputs, so an auxiliary task of guessing partners' cards was dropped before training.
Some difference in information therefore remains that training cannot remove under truthful official signals. We do not know how many matches it is worth.

## 11. The plateau

![Held-out win rate by generation in 3 v 3. Both settings rise between the first and second generation and stay within a few points afterwards.](figures/generations.svg)

**Figure 2.** Held-out win rate (%) by training generation in 3 v 3. Each panel keeps its own set of held-out opponents; the number of pairs and the deals vary. In the left panel, generation 7 is a 32-unit distillation of generation 6. Not every generation was deployed.

Three observations define the plateau.

1. **More training gives nothing measurable on new opponents.** In 3 v 3 signals, 1.5 million more matches gave −0.4 ± 0.5 held-out and 53.8% head to head (0198). A further 0.5 million gave a total of −0.1 ± 0.6 and 52.8% ± 1.0 (0206).
2. **It arrives early.** The second generation already reached 88.6% held-out. The ninth is at 88.6%.
3. **Head to head keeps moving a little.** Successive networks beat their predecessors by small margins while their results against the population do not change.

**Targeted training moves the policy without improving it.**
We made the shared champion one third of the opponents of the signals agent.
In 800,000 matches its win rate against that opponent rose from 28.6% to 49.4% ± 1.2.
It gained nothing against an _older_ shared agent that it had not met (+0.0 ± 3.7), lost 2.3 ± 0.7 points on held-out opponents and 3.5 ± 0.6 over the pool, and won 52.4% ± 1.1 against its former self (0207, 0208).
As one tenth of the pool, the same opponent brought about 5 points against itself and nothing elsewhere (0209, 0211).
The specialist had found a hole and not a better strategy.
The hole could be closed: an hour of training with signals networks in the pool took the shared agent from 50.6% to 70.3% ± 1.1 against the specialist, at no cost elsewhere (+0.2 ± 0.5 held-out; 0210, 0212).

**There is room above.**
Networks trained for three to six minutes against a single rule-based team win 5 to 9 points more against it than the general agent does.
The general agent is thus not at the limit of what the cards allow against each opponent.
Telling the network which opponent it faces did not recover that difference within 120,000 matches.

## 12. Exploitability and determinism

Sections 9 and 11 measure strength against populations.
This section asks how much an opponent gains by training only to beat the 3 v 3 signals champion, and whether playing the most probable move at every decision makes that easier.

### 12.1 Protocol

> **What is measured.** The win rate of a policy trained only to beat one frozen agent. It is a _lower bound_ on the agent's exploitability: a better attacker could win more.
>
> - **What the attacker knows.** It can play the frozen agent without limit. During training its moves are valued on the true deal. When evaluated it sees only its own cards and the signals, like any player, and does not search.
> - **Attacker.** A copy of the frozen agent, trained further with the method of Section 7.
> - **Budget.** 200,000 matches, with the frozen agent as the only opponent and no self-play, strange partners or matches without signals.
> - **Evaluation.** The final weights, without selecting among checkpoints, on 1,500 duplicate pairs with deals not used in training.
> - **What it does not show.** That people find the same exploit, that the attacker is a strong agent, or that the frozen agent could not repair the weakness.

### 12.2 Best responses

We started from the champion's own weights and trained for 200,000 matches (24 minutes) with the frozen champion as the only opponent, without self-play or strange partners.
We did it twice: against the champion as deployed, and against a version that samples each move from its policy.
Both best responses were then evaluated against both versions on new deals.

**Table 11.** Matches won by each best response. 1,500 duplicate pairs each, seed 95000 (0213, 0214).

| Trained against    | Champion, most probable move | Champion, sampling |
| ------------------ | ---------------------------: | -----------------: |
| Most probable move |              **72.6% ± 1.5** |        71.7% ± 1.6 |
| Sampling           |                  73.2% ± 1.5 |        71.5% ± 1.6 |

Two copies of one agent win 50% each. Two million matches of general training had taken the champion to 52.8% against the agent it started from. A tenth of that, spent against the champion alone, took its copy from 50% to 72.6%.
Three further facts qualify this.

- **The result repeats.** Two more runs with other seeds (0220, 0221) win 73.8% ± 1.5 and 73.6% ± 1.5 on the same deals: a range of 1.2 points over three runs. They found the same exploit, with 5.0 to 5.1 bets of falta envido per match against 4.8.
- **Determinism is not the cause.** We had predicted that sampling would cost the best response at least three points. The difference between each run and its counterpart is 1.1 points, within the margins. The weakness is in the policy itself.
- **The best response is a poor general agent.** Against three held-out rule-based teams it wins only 39% to 41% (400 pairs each), where the champion wins 82% to 91%. It also beats two earlier generations, 66.1% ± 1.9 and 71.2% ± 1.9 (1,000 pairs each), so they share the weakness.

The relation is therefore cyclic: the champion beats the rule-based teams, they beat the best response, and the best response beats the champion.
A single measure of strength cannot represent this, and an average over rule-based teams cannot reveal it.

### 12.3 What the best response exploits

**Table 12.** Behaviour per match, 1,500 matches per row pair. Envido points include those of declined bets.

| Match                          | Team                    | Points from envido | Points from the opener | Envidos opened | Envidos raised | Envidos declined |
| ------------------------------ | ----------------------- | -----------------: | ---------------------: | -------------: | -------------: | ---------------: |
| Champion against itself        | Champion (mean of both) |               13.9 |                   10.8 |            6.8 |            1.5 |              3.4 |
| Best response against champion | Best response           |               18.3 |                    7.6 |            1.1 |            5.4 |              3.0 |
|                                | Champion                |               11.1 |                    7.4 |           10.1 |            0.6 |              4.9 |

The two teams are level in the truco. The whole difference is in the envido.
The best response rarely opens it. It waits and raises, mostly to falta envido, with a mean tally of only 24.6 in the team's best hand, and the champion declines.

These counts suggest two habits that could be at fault: the champion opens too often, or it folds too easily when raised.
We separated them by changing one habit at a time by rule, without any training.

**Table 13.** The champion with one habit changed, against the best response. 1,500 duplicate pairs each. The last two columns give the cost elsewhere: mean win rate over four rule-based teams (700 pairs each), and against the unchanged champion.

| Change                                                                     | Against the best response | Four rule-based teams | Unchanged champion |
| -------------------------------------------------------------------------- | ------------------------: | --------------------: | -----------------: |
| None                                                                       |               26.9% ± 1.5 |                 87.0% |                50% |
| Never opens the envido                                                     |               32.6% ± 1.6 |                     – |        52.2% ± 1.5 |
| Accepts a falta envido when its estimated chance of winning it reaches 50% |           **65.7% ± 1.6** |                 87.0% |        45.9% ± 1.4 |
| The best response never raises the envido                                  |               52.7% ± 1.4 |                     – |                  – |

**The fault is in answering, much more than in opening.**
Without its raises the best response loses its whole advantage.
A fixed rule for answering falta envido, which compares the tally with random hands, takes the champion from 26.9% to 65.7%. Bars of 60% and 80% give 62.9% and 62.3%.
Never opening recovers under 6 points, and costs heavily against some opponents: from about 90% to 75.9% ± 2.1 against `sheriff`.

The rule changes nothing against the rule-based teams, which almost never raise to falta envido, so **our usual evaluation could not have shown this fault**.
It does cost 4 points against the unchanged champion. Accepting more often is therefore not simply better, and the right frequency depends on how often an opponent raises with weak hands.

A likely reason that training did not find a better answer is visible in the opponents.
Against the champion, four rule-based teams (`sheriff`, `bluffer`, `tuned` and `envido-lover`) raise the envido between 0 and 0.8 times per match, and `shover` 1.7 times. None of them raises to falta envido more than 0.01 times.
Earlier networks in the population do raise in this way, but less often than the best response (1.5 raises of any kind when the champion plays itself, against 5.4).

**Patching the habit moves the weakness.**
We expected the rule to close most of the hole, and trained a new best response against the champion with the rule, with the same protocol (0222).
It wins 70.1% ± 1.5 against it, close to the 72.6% of the first.
It still raises the envido 5.2 times per match, but bets falta envido only 1.9 times, against 4.8 for the first: it now raises to lower bets, which the rule does not cover.
It is also a sounder agent. It wins 53.4% ± 1.6 against the unchanged champion, and 79% and 86% against `sheriff` and `tuned` (400 pairs each).
Against the first best response it wins only 9.3% ± 1.5.
A rule thus protects from the attack that inspired it and from little else.
The weakness is in how the agent judges envido raises in general, and has to be corrected in training.

### 12.4 The cost of randomising

The champion's most probable move has a mean probability of 0.87, and under 0.90 in 33.6% of decisions. Table 14 compares it with the same network sampling its moves.

**Table 14.** The 3 v 3 signals champion choosing its most probable move, or sampling. 1,500 duplicate pairs each.

| Opponent                     | Most probable | Sampled |   ± |
| ---------------------------- | ------------: | ------: | --: |
| Itself, most probable        |         50.0% |   50.6% | 1.3 |
| `sheriff`, partner-aware     |         91.1% |   89.9% | 1.0 |
| `envido-lover`, live signals |         81.8% |   81.6% | 1.3 |
| `tuned`, partner-aware       |         86.0% |   86.1% | 1.1 |
| Search agent, 16 samples     |         78.0% |   78.0% |   – |

Sampling costs at most about one point against one of these opponents and nothing measurable against the others.
An earlier 1 v 1 agent behaved differently: sampling cut its hunter's win rate from 86.1% to 77.9%, but cost 3.4 points over the pool, and did nothing for a second agent (0035). That hunter had been trained against the deterministic version only. In Table 11 each version has its own best response, and the benefit disappears.

### 12.5 Payoff matrix

**Table 15.** Percentage of matches won by the row against the column, 3 v 3 signals. 500 duplicate pairs per cell (200 with the search agent), seed 98000. Margins are 2 to 3 points, and 3 to 5 with the search agent.

|                       | Champion (gen. 9) | Gen. 6 | Gen. 2 | Gen. 1 | Best response | Search agent | `tuned` | `shover` | `sheriff` |
| --------------------- | ----------------: | -----: | -----: | -----: | ------------: | -----------: | ------: | -------: | --------: |
| **Champion (gen. 9)** |                 – |     52 |     55 |     64 |        **27** |           80 |      87 |       88 |        91 |
| **Gen. 6**            |                48 |      – |     52 |     64 |        **34** |           76 |      89 |       88 |        91 |
| **Gen. 2**            |                45 |     48 |      – |     77 |        **26** |           84 |      87 |       87 |        90 |
| **Gen. 1**            |                36 |     36 |     23 |      – |        **44** |           66 |      90 |       86 |        87 |
| **Best response**     |            **73** | **66** | **74** | **56** |             – |       **56** |  **42** |   **44** |    **35** |
| **Search agent**      |                20 |     24 |     16 |     34 |        **44** |            – |      65 |       66 |        65 |
| **`tuned`**           |                13 |     11 |     13 |     10 |        **58** |           35 |       – |       62 |        55 |
| **`shover`**          |                12 |     12 |     13 |     14 |        **56** |           34 |      38 |        – |        49 |
| **`sheriff`**         |                 9 |      9 |     10 |     13 |        **65** |           35 |      45 |       51 |         – |

Without the best response, the agents are nearly ordered, and every generation beats every rule-based team by a wide margin.
The best response breaks the order: it beats all four generations, by 56% to 74%, and loses to the three rule-based teams, which are the weakest agents in the table.
The first generation, the weakest network here, resists it best.

### 12.6 A first round of a league

The natural next step is to train against the attackers, as in policy-space response oracles [7] and in the way that closed the shared agent's weakness (Section 11).
We ran three rounds.
Each trains the previous agent for 600,000 matches with earlier best responses among its opponents, and then trains a fresh best response against the result with the protocol of Section 12.1.

![Win rate of a fresh best response: about 73% against the champion, 70% with the falta rule, then 65%, 60% and 60% after each league round.](figures/league.svg)

**Figure 3.** Matches won by a fresh best response against each agent. Each dot is one training run; lines are 95% intervals over deals.

**Table 16.** Three rounds of league training. The third column is the win rate of a fresh best response, with 1,500 pairs. The fourth is that of an attacker that no round trained against (0222). Pool and held-out are differences from the champion on the same deals, 700 pairs per opponent (0215–0219, 0240–0245).

| Agent    | Best responses among opponents | Fresh best response | Attacker never met |       Pool |   Held-out |
| -------- | -----------------------------: | ------------------: | -----------------: | ---------: | ---------: |
| Champion |                              – |  72.6 / 73.8 / 73.6 |               55.6 |          – |          – |
| Round 1  |                        3 of 31 |         64.9 / 64.9 |               51.1 | −0.4 ± 0.5 | −0.7 ± 0.6 |
| Round 2  |                        5 of 34 |                60.3 |               35.4 | −0.5 ± 0.5 | −1.5 ± 0.6 |
| Round 3  |                        3 of 33 |                60.1 |               38.9 | +0.4 ± 0.5 | +0.1 ± 0.6 |

- **The league reduces exploitability without a measurable cost.** The advantage of a fresh attacker over parity falls from about 23 points to 10. The agent of the third round is level with the champion against the population, and wins 52.0% ± 1.1 against it. We propose it as its replacement in the application. The rest of this paper refers to the earlier champion.
- **It generalises in part.** The agents of rounds 2 and 3 also resist better an attacker that they had never met. Fresh attackers trained against them still find an advantage.
- **The dose matters.** With five of 34 opponents being best responses, the agent lost 1.5 points held-out. With three of 33 it recovered them.
- **It has not converged.** The third round brought no further reduction (60.3% to 60.1%), and an agent that loses 60% to a 20-minute attacker is still far from unexploitable. Rounds 2 and 3 have one attacker each. More rounds, more varied attackers or a different objective may be needed.

The usual metrics register almost nothing of this improvement: held-out +0.1, head to head 52.0%.
By the promotion rule of Section 4.2 the third agent would have been rejected.

## 13. Evidence from human play

People do beat these agents. We could replay six 1 v 1 matches won by people: four against an earlier champion and two against the current one. A second engine reproduced all six exactly.

- **The envido decided them.** The winners took 93 points from the envido and gave up 37, including one falta envido worth 22. In the truco they were level, 77 to 78.
- **The deals helped.** With the same cards in the same seat, the current champion would have finished 57 points ahead in total, close to the people's 55.
- **A recurring weakness.** Both victories over the current champion ended with it betting on the envido with a low tally (25 and 21) when its opponent was about to win.

The pattern agrees with Section 12.3: people, like the trained best response, drew level in the truco and won through the envido. The settings differ, 1 v 1 against 3 v 3, and six matches prove little, but two independent sources point to the same bet. We make no claim about how often people beat any of our agents.

These observations have a severe selection bias, because only human _wins_ were stored.
They cannot say how often people win.
For 2 v 2 and 3 v 3 no human results are stored at all, though the project's author reports beating the 3 v 3 agents repeatedly.
An agent that wins 9 of 10 matches against the population and loses often to a person would confirm that the population is a poor proxy for people. We do not have the data to establish it.

## 14. Discussion: what the wall is made of

We consider seven explanations. They are not exclusive.

**E1. The yardstick is close to saturated.** _Supported._ At 88% to 92% on held-out opponents there is little left to measure, and the luck of the cards sets a limit below 100% that we do not know. Distillation (Section 9.4) and successive generations (Section 11) show that head-to-head play separates agents that the held-out average does not.

**E2. The objective is the wrong one.** _Supported._ Training maximises the mean result against a fixed population. Nothing in it rewards being hard to exploit. The learner turns shared errors of the population into strategy (Section 9.1), trades one opponent for another (Section 9.3), and leaves holes that a specialist finds quickly (Section 11). The best response of Section 12 is the strongest evidence: 24 minutes of training were enough, three times out of three, to win about 73% against an agent that two million general matches had barely changed.

**E3. The population is too uniform.** _Supported in part._ Most opponents are threshold rules in different styles. Improving them gave the largest gains we saw with teams. What we cannot say is how much better opponents would give today, since our own networks are now the strongest we have.

**E4. Missing information.** _Supported in part._ It explains some of the gap between the signals and the shared settings (Section 10). It does not explain why each setting stops improving within itself.

**E5. Capacity.** _Not supported so far._ In 1 v 1, 32 units did as well as 128 in short runs. With teams, 32 units matched 128 over three seeds of 300,000 matches (Section 9.3), so width is not what limits short runs. We have not trained a network much larger than 130,000 parameters, nor one that reads the actions as a sequence with teams. The forgetting we saw is compatible with too little capacity.

**E6. The training signal.** _Open._ The value of a move assumes that everyone continues with their present policy, greedily for the learner. With one rollout per move, rare and subtle bluffs have a weak signal. The agent's main fault is precisely in a rare, large bet, but we have not tested whether a better signal would mend it. The learning rate also decays to a tenth in each run, which flattens the end of a run by design. Restarting it did not escape the plateau.

**E7. Deterministic play.** _Rejected here._ Sampling neither weakens the best response nor costs much (Section 12).

**Our reading.** Section 12.6 supports this account: changing the opponents to attackers moved exploitability by 13 points when millions of ordinary matches had moved nothing. The wall is not evidence that the agents are near optimal play. It is what one expects when the training objective and the measure of progress are the same average over a population that is nearly beaten. Within that frame, additional compute, inputs or penalties move the policy sideways. This suggests changing the frame before enlarging the network.

**On dropping exploitability from promotion.** We made that decision for speed, and accepted in writing that nothing would report an easier-to-exploit champion. The results above show the price: the champion was easy to beat for a trained opponent, and nothing reported it. A measure of that kind should return for each promoted agent.

## 15. Limitations

- **One run for most configurations.** The best response to the champion and the comparisons of mixture and width, with three seeds each, are the exceptions. For the rest we do not know the variance between seeds, and several comparisons differ by less than it could be.
- **Bundled changes.** Several steps changed opponents, length and settings together. We name the cases we know of.
- **Reuse of held-out opponents.** The same held-out sets served more than 20 comparisons and guided decisions, so they are no longer fully independent. One of them, the search agent, has a weaker version of itself in training.
- **Rule-based yardstick.** Both sets of opponents are mostly our own rule-based agents. No external agent was tested, because rules and interfaces differ.
- **Exploitability is a lower bound,** from one method, one initialisation and one budget. A stronger best response could win more.
- **Simulated signals.** The probabilities of noticing them are assumptions and not measurements of people.
- **No controlled human evaluation.** The human data are few, one against one, and only victories.
- **Static attack.** The best response faces a frozen agent. It does not show how the two would fare if both kept learning.
- **Unnumbered measurements.** A few results, marked as such or given without a note, come from one-off scripts that were not kept in the repository.
- **One variant,** to 30 points and without flor.

## 16. Conclusions and future work

1. **Very small networks play truco well by the standards we could build.** Thirteen thousand parameters in 1 v 1, and about 120,000 with teams, win around 9 of 10 matches against agents they never met, without search and small enough for a web page.
2. **The signal and the opponents mattered more than the model.** Playing out every legal move on the same cards, pricing it against the actual opponent, and correcting the opponents gave the gains. Memory, search, additional inputs and risk penalties did not.
3. **A population's errors are inherited.** Any flaw common to the opponents is learned as a strategy, and an evaluation on similar opponents rewards it.
4. **We hit a wall, and hit it early.** In 3 v 3 the second of nine generations already matched the last on held-out opponents.
5. **The wall belongs largely to our objective and yardstick.** The champion is far from optimal, since short specialised runs beat it 73% of the time, through a mistake that the population seldom punishes and our evaluation does not show. Neither sampling its moves nor patching the mistake with a rule protects it from a new attacker.
6. **Training against its attackers does help.** Three rounds took a fresh best response from about 73% to 60%, with no measurable loss against other opponents. It is the first change in 3 v 3 signals since the plateau that improved a measure of strength that matters, and our standard evaluation did not see it.
7. **Signals carry little of what partners would like to know.** An agent loses only 2 to 3 points without them, and other plays add little to what they tell about a partner's best card.

The experiments we would run next, in order:

1. **Continue the league of Section 12.6** for several rounds, with several attackers per round, until fresh best responses stop finding more, or until it is clear that they do not.
2. **Measure against people.** Store every finished match against the agents, won or lost, with consent, and use the human win rate as an external yardstick. Record envido openings, raises and answers, to test whether the pattern of Section 13 holds in a complete sample.
3. **Keep a locked test set.** Separate the opponents used to train, to choose between candidates, and to report. The last should include strategies, and not only combinations, that are new to the agents.
4. **Report exploitability and the worst opponent** for each promoted agent, with a fixed budget and several seeds, and not only averages.
5. **Improve the signal for rare, large bets:** more rollouts for decisions on envido raises and falta envido, sampled in place of greedy continuations, and a check of how far $W_o$ lags behind the policy.
6. **Change the objective.** Regularised self-play [9, 11] in place of a fixed population, first in 1 v 1, where theory applies and small abstractions of the game permit exact checks.
7. **Test capacity directly,** with a network an order of magnitude larger, distilled afterwards for deployment, once the opponents are harder.
8. **Learn the signalling policy,** within the official signals, including when to stay silent.

## 17. Reproducibility and statements

**Code and records.** The simulator, agents, training code, weights and experiment notes are in the project repository. Each numbered note was opened with its hypothesis before the result, and contains the exact command, seed, results and verdict. The number of threads is fixed, so a command gives the same agent on any machine, except where a run is limited by time.

**Human data.** Section 13 uses six matches, without any information that identifies the players.

**Use of AI tools.** Much of the code, the experiments, the analysis and the text of this paper was produced with Claude, an AI model by Anthropic, under the direction of the human author. The human authors are responsible for the whole content.

## References

1. M. Zinkevich, M. Johanson, M. Bowling, C. Piccione. _Regret Minimization in Games with Incomplete Information._ NIPS, 2007.
2. M. Lanctot, K. Waugh, M. Zinkevich, M. Bowling. _Monte Carlo Sampling for Regret Minimization in Extensive Games._ NIPS, 2009.
3. N. Brown, A. Lerer, S. Gross, T. Sandholm. _Deep Counterfactual Regret Minimization._ ICML, 2019. arXiv:1811.00164.
4. N. Brown, A. Bakhtin, A. Lerer, Q. Gong. _Combining Deep Reinforcement Learning and Search for Imperfect-Information Games._ NeurIPS, 2020. arXiv:2007.13544.
5. M. Schmid et al. _Student of Games: A unified learning algorithm for both perfect and imperfect information games._ Science Advances 9(46), 2023. arXiv:2112.03178.
6. J. Heinrich, D. Silver. _Deep Reinforcement Learning from Self-Play in Imperfect-Information Games._ 2016. arXiv:1603.01121.
7. M. Lanctot et al. _A Unified Game-Theoretic Approach to Multiagent Reinforcement Learning._ NIPS, 2017. arXiv:1711.00832.
8. J. Perolat et al. _Mastering the game of Stratego with model-free multiagent reinforcement learning._ Science 378, 2022. arXiv:2206.15378.
9. S. Sokota et al. _A Unified Approach to Reinforcement Learning, Quantal Response Equilibria, and Two-Player Zero-Sum Games._ ICLR, 2023. arXiv:2206.05825.
10. S. Sokota, G. Farina, D. J. Wu, H. Hu, K. A. Wang, J. Z. Kolter, N. Brown. _The Update-Equivalence Framework for Decision-Time Planning._ 2023. arXiv:2304.13138.
11. M. Rudolph et al. _Reevaluating Policy Gradient Methods for Imperfect-Information Games._ ICLR, 2026. arXiv:2502.08938.
12. D. Zha et al. _DouZero: Mastering DouDizhu with Self-Play Deep Reinforcement Learning._ ICML, PMLR 139, 2021. arXiv:2106.06135.
13. G. Yang et al. _PerfectDou: Dominating DouDizhu with Perfect Information Distillation._ 2022. arXiv:2203.16406.
14. E. Zhao, R. Yan, J. Li, K. Li, J. Xing. _AlphaHoldem: High-Performance Artificial Intelligence for Heads-Up No-Limit Poker via End-to-End Reinforcement Learning._ AAAI 36, 2022.
15. F. Timbers et al. _Approximate Exploitability: Learning a Best Response._ 2020. arXiv:2004.09677.
16. V. Murgoci, M. Spaan, Y. Oren. _AlphaExploitem: Going Beyond the Nash Equilibrium in Poker by Learning to Exploit Suboptimal Play._ 2026. arXiv:2605.09150.
17. Vargas, Paulus, Silva. _Active Learning and Case-Based Reasoning for the Deceptive Play in the Card Game of Truco._ BRACIS, LNCS 13073, 2021. doi:10.1007/978-3-030-91702-9_21.
18. G. R. Moura. _Aprendizado por Reforço e Busca em Tempo de Teste para o Truco Goiano._ Undergraduate thesis, Universidade Federal de Goiás, 2026. <https://github.com/gustavomoura628/truco-goiano-tcc>.
19. _truco-cfr_ (model). <https://huggingface.co/tomzv1/truco-cfr>.

## Appendix A: hyperparameters

**Table A1.** Reinforcement phase of the last team runs.

| Parameter                        | Value                                                                           |
| -------------------------------- | ------------------------------------------------------------------------------- |
| Matches per batch                | 400                                                                             |
| Passes and minibatches per batch | 3 × 4                                                                           |
| Optimiser                        | Adam (0.9, 0.999, 1e-8)                                                         |
| Learning rate                    | 5e-4, or 4e-4 in the last two generations' final runs, decaying linearly to 10% |
| Gradient norm clip               | 1                                                                               |
| Entropy coefficient $\beta$      | 0.01                                                                            |
| KL coefficient $\lambda$         | 1.0                                                                             |
| Weight averaging                 | exponential, 0.99                                                               |
| Decisions evaluated              | 50%                                                                             |
| Rollouts per legal move          | 1                                                                               |
| Self-play                        | 20%                                                                             |
| Matches with a strange partner   | 10% (signals), 0% (shared)                                                      |
| Matches without signals          | 15%                                                                             |
| Matches from a random score      | 30%                                                                             |
| Falta envido penalty $c$         | 0.1                                                                             |
| Threads                          | 4                                                                               |

## Appendix B: opponents

**Rule-based styles.** `tidy` (default thresholds), `sheriff` (accepts truco with weak hands, to punish bluffs), `caller` (accepts any truco), `thrifty` (bets the envido only with a high tally), `envido-lover` (always bets and accepts the envido), `bluffer` (bluffs in half of its chances and plays cards at random), `bluff_caller` (bluffs in about a third), `maniac` (calls and accepts everything), `falta-lover` (calls falta envido at every chance), `shover` (opens with real envido), `quiet` (never opens the truco, but raises it) and `tuned` (thresholds optimised in 1 v 1).

**Team layers.** Each style is combined with a layer of teamwork: `alone` (none), `partner` (does not waste cards on a partner's winning round, and signals), `live` (signals as soon as allowed), `liar` (false signals) and `oracle` (sees its partners' cards).

**Search agent.** For each move it samples the hidden cards, plays every sample out with simple rules in all seats, and takes the best mean. The held-out version uses 16 samples and training versions use 4 or 5.

**Held-out, signals:** `sheriff`+`partner`, `thrifty`+`live`, `caller`+`liar`, `bluffer`+`liar`, `envido-lover`+`live`, `bluff_caller`+`live`, `tuned`+`partner`, a mixed team of `quiet` and `falta-lover`, and the search agent without shared cards.

**Held-out, shared:** `tuned`, `bluff_caller`, `quiet` with `bluff_caller`, and `tuned` with `sheriff`, all with `oracle`; `tuned`+`live`; and the search agent with shared cards.

The same style may appear in training with one layer and in the held-out set with another. Held-out opponents are therefore new combinations, and not always new styles.

## Appendix C: index of experiments

Notes are in `frontend/src/lib/bots/notebook/notes/`, named by number.

| Notes                | Subject                                                          |
| -------------------- | ---------------------------------------------------------------- |
| 0001–0014            | Rules, probability tables and determinized search, 1 v 1         |
| 0015–0040            | Early reinforcement learning, hunters, populations, tabular CFR  |
| 0041–0062            | Coordination, signals, codes and bounds with rule-based teams    |
| 0063–0071            | Endgame solver; matches played by people                         |
| 0085–0097            | Reward per decision; falta envido; improvement loop with hunters |
| 0101–0111            | The current 1 v 1 network, ablations, memory and search          |
| 0117–0139            | First team networks; corrected and harder opponents              |
| 0140–0172            | Falta envido; search agent's weight; width and mixture           |
| 0173–0178            | Distillation                                                     |
| 0179–0206            | Penalties, signals, memory of answers, forgetting, plateau       |
| 0207–0212            | Training against the shared agent, and closing its hole          |
| 0213–0214, 0220–0222 | Best responses to the 3 v 3 signals champion                     |
| 0215–0219, 0240–0245 | League training against best responses                           |
| 0223–0229            | Mixture and width, repeated with other seeds                     |
