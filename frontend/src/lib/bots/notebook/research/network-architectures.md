# Networks and training for card-game bots

2026-12-23. What the literature uses for games with hidden cards, and what of it was worth trying here. It follows [poker-ai.md](poker-ai.md), which covers the game-theory side. The outcomes were added after the runs.

## Where the champion was limited

`rl-falta-lover-clutch` is one layer of 32 units over 34 summary numbers and 10 to 14 counts about the rival. Three limits stood out:

- **It doesn't choose the card.** "Play a card" is one move, and the smart bot's rule picks which. Exact endgames (note 0065) had already shown card play was worth something.
- **It doesn't see its cards**, only its best card, the mean and a win chance worked out under random play.
- **It is small.** Note 0096 closed the holes the hunters used by getting worse against most other rivals.

## What was tried

| Idea                                        | From                                                                                                                                                                  | Here                                                                                     |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| The net sees raw cards and past moves       | AlphaHoldem: its card and action tensors rate 1597 Elo in its ablation, against 78 for a flat vector and 896 with no history                                          | One-hot cards by truco rank and round, and who sang what in which round (`deep`)         |
| A deeper net with a skip connection         | The usual shape: three layers of 512 in the reevaluation below, residual layers in a truco Deep CFR bot                                                               | Two layers of 128 or 32, the second added to the first                                   |
| Plain policy gradients, well regularized    | Reevaluating Policy Gradient Methods (ICLR 2026): over 7,000 runs on five games, PPO, PPG and MMD beat the fictitious play, double oracle and CFR methods it compared | All legal moves' worths at once, an entropy bonus and a KL toward the policy that played |
| Learn the worth of each move, play the best | DouZero (deep Monte Carlo) in DouDizhu                                                                                                                                | `--learn value`                                                                          |
| Hidden cards help training, never play      | PerfectDou: a critic that sees every hand wins 73.2% against DouZero, 71.7% without seeing them                                                                       | Already here: every legal move is replayed on the real cards (ADR 0006)                  |
| A learned memory of the rival               | AlphaExploitem: a transformer over past hands earned about twice as much from exploitable rivals in Leduc poker                                                       | An average over past hands (`--history set`) or a GRU (`--history gru`)                  |
| Search while playing                        | Update-equivalent search: one mirror-descent step from the net's policy with sampled worths                                                                           | `deepsearch`                                                                             |
| Start from a teacher                        | Standard distillation                                                                                                                                                 | Every design starts by imitating rl-improve-0097                                         |

## What came of it

Matches won over the old champion after 15 minutes of training on 4 cores, one run each, on fresh deals (note 0105). "Held out" are 14 saved bots none of them trained against.

| Design                                    | Pool   | Held out |
| ----------------------------------------- | ------ | -------- |
| Today's net, trained as long (control)    | +3.6%  | +5.4%    |
| 128 units, the card by rule               | +5.9%  | +20.4%   |
| 128 units, choosing the card              | +9.7%  | +24.3%   |
| The same, learning each move's worth      | +8.4%  | +29.8%   |
| The same, with a learned memory (average) | +10.3% | +24.7%   |
| The same, with a learned memory (GRU)     | +10.2% | +23.1%   |
| 32 units, choosing the card               | +10.7% | +27.7%   |

- Choosing the card was worth about 4% over the pool. Size wasn't: what a small net loses per match it wins back by playing four times as many.
- The poker result about memory didn't carry over. The learned memory helped against the rivals it trained on and hurt against new ones once trained for an hour (note 0110). AlphaExploitem did gain on its held-out opponents.
- Search didn't pay (notes 0106, 0107).

## Sources

Opened and read, some only in part:

- [Reevaluating Policy Gradient Methods for Imperfect-Information Games](https://arxiv.org/html/2502.08938v3)
- [AlphaHoldem](https://ojs.aaai.org/index.php/AAAI/article/view/20394/20153)
- [AlphaExploitem](https://arxiv.org/html/2605.09150)
- [PerfectDou](https://arxiv.org/html/2203.16406v7)
- [The Update-Equivalence Framework for Decision-Time Planning](https://arxiv.org/html/2304.13138v3)
- [A Deep CFR pull request in a truco bot](https://github.com/fede-h/truco-bot/pull/4): a three-layer residual net over 156 inputs, distilled from an MCCFR table; it gives no win rates

Found but not read:

- [DouZero](https://arxiv.org/pdf/2106.06135) (known from PerfectDou's comparison)
- [Reinforcement learning and test-time search for truco goiano](https://github.com/gustavomoura628/truco-goiano-tcc), a 2026 thesis: the page wouldn't load. The closest work to this one, worth a look
