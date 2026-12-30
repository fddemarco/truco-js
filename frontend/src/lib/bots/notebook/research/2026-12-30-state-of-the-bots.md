# Truco bots: what we know, and where we are stuck

2026-12-30. A summary to share with people who haven't seen the project, true on its date.
We are looking for ideas: the questions are [at the end](#questions-for-you).

## In short

- Our bots are small neural nets trained by reinforcement learning in a simulator, on 4 CPU cores. They play in the browser.
- They beat every rule bot we have: about 9 partidos in 10.
- The 3 v 3 net with señas has stopped improving. 2 million more partidos gave nothing measurable against rivals it never met.
- People still beat it, and we don't know how often: finished 2 v 2 and 3 v 3 games aren't saved.
- We suspect the rivals and the yardstick as much as the net. Nearly all of our test rivals are rule bots.

## The game

- Argentine truco, to 30 points, without flor: 1 v 1, 2 v 2 or 3 v 3, with a deck of 40 cards and three cards each.
- A **mano** is up to three tricks (**rondas**). A **partido** is many manos.
- There are two bets: **envido**, on the points of your best two cards of a suit (your **tanto**, 0 to 33), and **truco**, on winning the rondas. Each can be raised, accepted or refused, and bluffing is normal.
- **Falta envido** is the highest bet. While both teams are in the first half of the partido, whoever wins it wins the partido. After that it is worth what the leader still needs.
- With partners, players can pass **señas**: agreed signs that show a good card, which rivals may notice.
- For research, it is a game of hidden information, with bets. With partners it is also two teams against each other, each with players who don't see one another's cards.

## The bots

There are five champions: one for 1 v 1, and two kinds for each of 2 v 2 and 3 v 3.

- **"Usa señas"** sees its own cards and the señas it notices. It plays with and against people.
- **"Comparte cartas"** also sees its partners' cards. It plays against a person who controls a whole team.

| Champion               | Inputs | Hidden layers | Weights |
| ---------------------- | ------ | ------------- | ------- |
| 1 v 1                  | 370    | 2 of 32       | 13,258  |
| Teams, usa señas       | 750    | 2 of 128      | 113,930 |
| Teams, comparte cartas | 877    | 2 of 128      | 130,186 |

### What the net sees and chooses

- **Inputs,** mostly one-hot: its cards by rank, every card played by seat and ronda, who sang what and when, the score, its tanto, the tantos said aloud, the señas noticed, and about 50 summary numbers.
- **Memory of the rival:** 14 counts of what the rival team did in earlier manos. There is no recurrent layer or attention.
- **Output:** a probability for each of 10 moves: three cards, envido, real envido, falta envido, truco or a raise, quiero, no quiero and going to the mazo. The team nets never use the last one.
- **At the table it always plays its most likely move.** In training it draws the move from those probabilities.
- **Señas aren't learned.** A fixed rule makes them, always true.
- It takes about 0.02 ms a decision, with no search.

### How it trains

1. **Imitation.** A new net first copies an earlier bot.
2. **Whole partidos against a pool.** The pool has rule bots of different styles, earlier nets and a search bot, drawn evenly. About 20% of partidos are against itself.
3. **Reward per decision, not per partido.** For about half of the decisions, every legal move is played out on the same real cards. Each is worth the chance of winning the partido from the score it leads to, against that rival. The net never sees the hidden cards.
4. **Update.** The policy moves toward the better moves, with an entropy bonus and a KL penalty that keeps it near the policy that played (mirror descent).

A long 3 v 3 run is 1.5 million partidos in a little over two hours.

## How we measure

- **Duplicate deals:** each deal is played twice with the teams swapped, to cancel most of the luck.
- **Three numbers:** partidos won over the training pool, over rivals **held out** of training, and head to head against the current champion.
- **To replace a team champion** we ask for at least 55% head to head and 1 point more over the held-out rivals.
- **We don't measure how exploitable a bot is.** We used to train "hunters", bots that only learn to beat one other bot, and stopped because they were slow ([ADR 0009](../../../../../../docs/adr/0009-promote-on-the-test-population-alone.md)).

| Champion               | Won over the pool | Won over held-out rivals | Note |
| ---------------------- | ----------------- | ------------------------ | ---- |
| 1 v 1                  | 94.7%             | 89.1%                    | 0110 |
| 2 v 2, usa señas       | 92.8%             | 90.1%                    | 0171 |
| 3 v 3, usa señas       | 91.4%             | 88.6%                    | 0206 |
| 2 v 2, comparte cartas | 93.9%             | 87.8%                    | 0200 |
| 3 v 3, comparte cartas | 94.7%             | 91.1%                    | 0204 |

Each row has its own rivals, so rows can't be compared with each other.
The hardest held-out rival for 3 v 3 usa señas is the search bot: it wins 77.3% against it.

## What worked

Most of these are one run each. The four-digit numbers are notes in [`notebook/notes/`](../notes/).

- **Letting the net see its cards and choose which to play** (0105). Before, it read summaries and a rule picked the card. This was the largest jump in 1 v 1: +9.7% over the pool, against +3.6% for the old design trained as long.
- **Rewarding each decision** by playing out every legal move on the same cards, priced against the actual rival (0087): +3.4% at the training check, against about 0% for a reward per mano.
- **Better rivals.** Rule bots that folded hands they were already winning taught the net bad bluffs (0123). Rivals that accepted falta envido too easily taught it to sing it out of nothing (0149 to 0156).
- **A wider net with an even mix of rivals** (0168 to 0171): +2 points over held-out teams, and 55 to 56% head to head. The wider net with the old mix gained nothing.
- **A big net teaching a small one** (0173 to 0178): two minutes keep nearly all of the gain against held-out teams, and under half of it head to head.
- **An extra penalty for losing a falta envido with a poor tanto** (0188, 0191): 22 to 36% fewer of them at a mild setting, for about the same wins.

## What didn't

- **More training of the same kind** in 3 v 3 usa señas: 52.8% ±1.0 head to head, -0.1% ±0.6 over held-out teams (0194 to 0206).
- **More weight for the hardest rivals:** it gains against those and loses against the rest (0157 to 0167). Leave one out of a long run and the net forgets it (0199).
- **A learned memory of the rival** (GRU, 1 v 1): better against known rivals, worse against new ones (0109, 0110). In 3 v 3, remembering how rivals answer added nothing (0192).
- **Win chances as inputs** for the team nets: nothing. The net already works them out.
- **Search on top of the net:** nothing clear in 1 v 1, for about 280 times the time (0106, 0107). In 3 v 3 it wins 57.7% ±2.6 against the same net without it, but gains nothing against three rule teams and the search bot.
- **Showing more cards by seña:** 50.3% (0185). The 3 v 3 champion loses only 2 to 3 points when it makes no señas at all.
- **Tabular CFR** in 1 v 1: 21% worse over the pool, and far from converged after 600,000 iterations (0040). Deep CFR hasn't been tried.
- **Training usa señas against comparte cartas** as a third of its rivals, today: from 28.6% to 49.4% against that bot, but 2 to 3 points worse against the others, and nothing gained against an older comparte cartas bot. It had found one bot's weak spot.

## Where the wall may come from

These are hypotheses, with the evidence we have.

1. **The yardstick is nearly full.** At 89% against held-out rivals there is little left to gain, and those rivals are rule bots and one search bot. A better player against people might not show.
2. **It learns to beat a population, not to be hard to beat.** Nets trained against one rival alone win 5 to 9 points more against it, and today's fine-tuning found a hole in a champion within 800,000 partidos. In 1 v 1, hunters won 67% to 86% against several older champions that looked better by the pool.
3. **It is predictable.** It always plays its top move, but in 3 v 3 that move has under 90% of the probability in about a third of its decisions.
   - Drawing the move instead costs nothing we can measure: 50.6% ±1.3 against itself, and within the margin against four rivals (1,500 pairs each, measured today outside the notes).
   - In 1 v 1, an older bot that drew its moves cut a hunter's wins from 86% to 78%, and lost 3.4% over the pool (0035).
4. **Information.** Usa señas wins about 29% against comparte cartas, which sees its partners' cards. Some of that gap can't be closed.
5. **Little compute and a plain net.** 4 CPU cores, two dense layers (the second is added to the first) and hand-made inputs. We haven't tried a much larger net, or one that reads the moves as a sequence, with partners.

### What people's games show

We replayed six 1 v 1 wins by people against earlier and current champions. Only wins are saved, so this says nothing about how often people win.

- **The envido made the difference:** 93 points to 37, one falta of 22 included. The truco was even, 77 to 78.
- **The cards were good too.** With the same cards, the champion in the person's seat does about as well: +57 points against +55.
- **A possible weak spot:** both wins over the current champion ended with it betting on the envido with a poor tanto (25 and 21) when the person was about to win.

## Next ideas

- Save every finished team game against the bots, won or lost, and use people's results as a yardstick.
- Draw moves from the policy at the table, and see if people win less.
- Bring back a cheap measure of exploitability for the team bots.
- Fit a sparring bot to people's games once there are enough.

## Questions for you

1. How would you measure progress when every test rival is already beaten 9 times in 10?
2. Is a pool of rivals the wrong goal here? Would you go for something closer to an equilibrium (Deep CFR, a regularized policy gradient in self-play, a league with exploiters), and does that make sense with teams of three?
3. With 4 CPU cores and a net that must run on a phone, what would you spend the compute on: a bigger net, search in training, or better rivals?
4. How would you learn señas, when partners must agree on what they mean and rivals can read them?
5. How would you use a few hundred games by people: as a test, to imitate, or to adapt to one player during a partido?

## Where to look

- The net: [`bots/deep.ts`](../../bots/deep.ts) and [`bots/teamdeep.ts`](../../bots/teamdeep.ts). Its training: [`lab/deep.ts`](../../lab/deep.ts) and [`lab/teamDeep.ts`](../../lab/teamDeep.ts).
- Findings: [`insights.md`](../insights.md). Open ideas: [`ideas.md`](../ideas.md).
- What we took from the literature: [networks](network-architectures.md) and [poker](poker-ai.md).
- Why it is built this way: ADR [0006](../../../../../../docs/adr/0006-reward-decisions-and-gate-promotions.md), [0020](../../../../../../docs/adr/0020-the-champion-chooses-its-cards.md) and [the two kinds of team champion](../../../../../../docs/adr/2026-12-28-two-kinds-of-team-champion.md).
