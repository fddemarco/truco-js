# Ideas

Open ideas, best first. `- [ ]` open, `- [x]` done (cite the note), `- [-]` dropped (cite the note).
Each says what it changes, why we expect it to help, and how we'd see it.

- [x] P1 Tune the threshold family around the champion (mentiroso): its 9 params were set by hand. Note 0001: +18% win rate, kept and promoted.
- [x] P1 A bluff-punishing baseline: caller and sheriff joined the pool (note 0002: the champion still beats them, 55-59%).
- [x] P1 Heuristic v2 (note 0003, smart family: +7.0% over the champion, promoted). Score awareness: falta envido and accepting the truco depend on the score (malas/buenas, how much the rival lacks). The threshold bots ignore it entirely.
- [x] P1 Heuristic v2 (note 0003), card play: keep the best card for the third ronda after winning the first, play the cheapest winner second, and use the parda rules (7.6). Card order is a fixed rule today.
- [x] P1 (note 0004: odds family, +1.3% over smart, promoted) Win-chance tables per canto from the seen cards (Franco): P(win the envido) by tanto, position and the rival's visible card; P(win the mano) by my cards, rondas and the card on the table. Decide on expected points instead of rank thresholds.
- [x] P2 (notes 0009-0011) Win-chance tables that read the rival's cantos (tables2.json): only when built from games against a pool of singers, not self-play.
- [ ] P2 Read the rival: the tanto said in the envido (or "son buenas") bounds the rival's cards; cards already played change what the best remaining card is worth.
- [x] P2 (note 0005: pimc family, +1.4% over odds and 63.4% head to head, promoted) Sampling search (PIMC): sample the rival's hidden cards consistent with what was said and played, play each sample out with the champion, pick the move with the best expected points.
- [-] P1 Search the cantos without strategy fusion (note 0006: not the cause; the rollout rival model is).
- [ ] P2 A rollout rival that answers like the opponent in front of it: fit its accept and bluff rates online (note 0006).
- [ ] P2 Model the opponent: weight the sampled deals by each opponent's own past moves, not the champion's (caller -5.1% in note 0005).
- [x] P2 PIMC samples vs time (notes 0007, 0008): 32 loses 0.9%, 512 gains +0.7% +/- 0.8 at 3x the time; keep 128.
- [-] P1 PIMC with the v2 odds bot (odds2-pool-1) in the rollouts (notes 0012, 0013: searching cantos -11.7%, cards only +0.7% +/- 0.5 at 450x the time).
- [-] P2 (note 0014: +1.1% worse over the pool, better head to head) Rebuild tables2 with odds2-pool-1 in the pool and retune (an iteration of the table/bot loop); watch held-out ahorrativo, which lost 5.5% in note 0011.
- [ ] P2 Pick the search by the rival: card search wins 3-8% against strong bots and loses ~4% against simple ones (note 0013); a cheap read of the rival's style (how often it sings, calls, folds) could switch it on.
- [ ] P2 Weight the deals that build tables2 by how often each style shows up among real players; today the pool's mix decides what a canto means (notes 0011, 0014).
- [ ] P3 Let two tables versions live side by side (a path per bot instead of one global TABLES2) so table builds can be compared head to head.
- [x] P1 (notes 0015-0020) Self-play RL (Franco): an actor-critic net over the cantos, league of snapshots + pool, gated eval per iteration. 8M manos (6 minutes) take it from 41% to ~83% over the pool; it beats odds2-pool-1 head to head (66%) but trails it over the pool by ~3.5%.
- [x] P1 (notes 0021, 0022: whole partidos promoted, +0.6% over odds2-pool-1; the memory added nothing against the pool) RL with partido memory: train on whole partidos and give the net running counts of what this rival did in earlier manos (truco sung, folds, bluffs shown at showdown), so it learns the rival instead of a fixed mix; the tables stay pure statistics (Franco).
- [ ] P2 RL over the card play too (macro 0 today is the smart rule): add the three cards as actions.
- [ ] P2 RL eval gate on a rotating seed, and a fresh-seed check before keeping a snapshot: the best-of-N gate result overstates the policy by 2-3% (note 0018).
- [ ] P2 Rival memory against bots that change style mid-partido (a pool bot that switches presets every few manos): the case where note 0021's memory should pay.
- [ ] P2 Gate RL iterations on `--metric start` too: the bot plays every score, and the start metric separates bots with tighter intervals.
- [ ] P2 Card play by the net (today the smart rule plays the card): caller is now the weakest matchup (-5.0%, note 0022).
- [x] P1 (notes 0023-0025: rl-maniac2-mem promoted, 90.7% against maniac) Train against maniac: every lab bot leaks to it (odds2-pool-1 wins only 54% where Elo predicts 89%, ratings.md). Add maniac to the RL training pool and the default eval pool.
- [ ] P2 Difficulty levels for players from the Elo ladder: the champion at noise 0.5 / 0.25 / 0.1 / 0 sits at about 1165 / 1313 / 1450 / 1584.
- [x] P2 (note 0026: prioritized opponents, smart-tuned-1 +7.1%) Win back smart-tuned-1 (-4.7% for rl-maniac2-mem, note 0025) without losing maniac: weight the training pool by each bot's current loss rate (prioritized opponents).
- [ ] P1 Measure exploitability every time a champion is promoted: train a hunter against it (note 0029) and report its win rate next to the Elo.
- [ ] P2 Feed the learned showdown model (note 0030) to the RL net as an input or an auxiliary head: 10.7% better than the tables at reading the hand.
- [ ] P2 Pools by archetype, not by bot (note 0028): folder, caller, maniac, envido-lover, value-singer, bluffer.
- [x] P2 (notes 0036-0040: magnet keeps exploitability at the champion's level; Nash/PSRO beats the champion head to head; tabular MCCFR unconverged) From the poker research (https://claude.ai/artifact/6riwchficAYvhVKLU8pPAb): a KL penalty toward the averaged weights (magnetic mirror descent / Nash policy gradient); opponents drawn by Nash weights from the round robin; tabular MCCFR for the 1v1 mano with a partido-chance table by score.
- [ ] P2 Deep CFR or a ReBeL-style value net for the canto decisions only, with hand strength from the random-play tables as the input (note 0040: tables don't converge).
- [ ] P1 Team señas that carry what the holder can't act on alone: "pass the truco to me" (a partner with a brava stays quiet so the rival doesn't fold early), the envido for the team's best tanto (who should sing it), and answers to a rival's canto from the team's combined hand.
- [ ] P1 RL for teams: one shared policy for every seat of a team over the TeamObservation (the señas noticed as inputs), trained against the team pool, then a hunter to measure its exploitability, as in 1 v 1.
- [ ] P2 Spy bots: read leaked rival señas into both answering and card play (which rival holds the brava, whether to save my card), and an adaptive signaller that stops when the rivals show they read señas.
- [ ] P2 The reglamento format (redondas plus pica-pica manos with three duels): a sim for the three-duel pica-pica hand, then one bot that plays both.
- [ ] P2 Rated team bots at the table (parejas and redonda, the host's browser plays them), like the 1 v 1 roster.
- 2026-12-14. Tune the team core's thresholds in team play, with the socio layer on (notes 0051, 0049): reading noise paid as aggression, so the sheriff thresholds are too cautious with partners. A tuned core should absorb that, and then reading's value should drop to its information part.
- 2026-12-14. A seña layer that knows the table's odds: discount reads by the error e (trust a brava seen twice more than once), lean only when e is low, lie only when q is high or partners can't read (notes 0051, 0052).
- 2026-12-14. Private conventions: partners agree on a remapped seña set (or a "this one is a lie" marker), so a lie fools rivals but not partners; measure against spying rivals across the leak grid.
- 2026-12-14. Clique v2 (notes 0055, 0056): spend the 3 bits on what the oracle shows matters, the team's truco strength and exact tanto in 3 v 3; roles by position (the mano opens, later players answer what they saw, the hub on the other side summarizes); error detection for codes (repeat a seña, or a checksum seña in the next ronda) so deceptive codes survive transmission error.
- 2026-12-14. A joint planner for the clique oracle (one search over the team's cards) to measure how much of the gap per-seat card choice still leaves.
- 2026-12-14. Rated team bots at the strict table with off-turn señas: the engine has `senas_off_turn`; the UI and the host's bot driver need a seña window for seats not to act (notes 0058, 0060).
- 2026-12-14. A tighter coordination bound: a joint planner over the team's cards since the per-seat oracle is beaten by live señas in 2 v 2 even without spies (note 0058).
