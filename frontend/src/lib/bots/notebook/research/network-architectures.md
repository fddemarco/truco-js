# Networks and training for card-game bots

2026-12-23. What the literature uses for games with hidden cards, and what of it was worth trying here. It follows [poker-ai.md](poker-ai.md), which covers the game-theory side. The Outcome column was filled in after the runs.

## Where the champion was limited

`rl-faltero-clutch` is one layer of 32 units over 34 summary numbers and 10 to 14 counts about the rival. Three limits stood out:

- **It doesn't choose the card.** "Play a card" is one move, and the smart bot's rule picks which. Exact endgames (note 0065) had already shown card play was worth something.
- **It doesn't see its cards**, only its best card, the mean and a win chance worked out under random play.
- **It is small.** Note 0096 closed the holes the hunters used by getting worse against most other rivals.

## What was tried

| Idea                                       | From                                                                                                                                                                     | Here                                                                                   |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| The net sees raw cards and past moves      | AlphaHoldem: its card and action tensors rate 1597 Elo in its ablation, against 78 for a flat vector and 896 with no history                                             | One-hot cards by truco rank and ronda, and who sang what in which ronda (`deep`)        |
| A deeper net with a skip connection        | The usual shape: three layers of 512 in the reevaluation below, residual layers in a truco Deep CFR bot                                                                  | Two layers of 128, or of 32, the second added to the first                              |
| Plain policy gradients, well regularized   | Reevaluating Policy Gradient Methods (ICLR 2026): over 7,000 runs on five games, PPO, PPG and MMD beat the fictitious play, double oracle and CFR methods it compared    | All legal moves' worths at once, an entropy bonus and a KL toward the policy that played |
| Learn the worth of each move, play the best | DouZero (deep Monte Carlo) in DouDizhu                                                                                                                                   | `--learn value`                                                                        |
| Hidden cards help training, never play     | PerfectDou: a critic that sees every hand wins 73.2% against DouZero, 71.7% without seeing them                                                                         | Already here: every legal move is replayed on the real cards (ADR 0006)                 |
| A learned memory of the rival              | AlphaExploitem: a transformer over past hands earned about twice as much from exploitable rivals in Leduc poker                                                          | An average over past manos (`--history set`) or a GRU (`--history gru`)                 |
| Search while playing                       | Update-equivalent search: one mirror-descent step from the net's policy with sampled worths                                                                              | `deepsearch`                                                                           |
| Start from a teacher                       | Standard distillation                                                                                                                                                    | Every design starts by imitating rl-improve-0097                                        |
