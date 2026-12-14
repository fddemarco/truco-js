# Ideas

Open ideas, best first. `- [ ]` open, `- [x]` done (cite the note), `- [-]` dropped (cite the note).
Each says what it changes, why we expect it to help, and how we'd see it.

- [x] P1 Tune the threshold family around the champion (mentiroso): its 9 params were set by hand. Note 0001: +18% win rate, kept and promoted.
- [x] P1 A bluff-punishing baseline: caller and sheriff joined the pool (note 0002: the champion still beats them, 55-59%).
- [x] P1 Heuristic v2 (note 0003, smart family: +7.0% over the champion, promoted). Score awareness: falta envido and accepting the truco depend on the score (malas/buenas, how much the rival lacks). The threshold bots ignore it entirely.
- [x] P1 Heuristic v2 (note 0003), card play: keep the best card for the third ronda after winning the first, play the cheapest winner second, and use the parda rules (7.6). Card order is a fixed rule today.
- [x] P1 (note 0004: odds family, +1.3% over smart, promoted) Win-chance tables per canto from the seen cards (Franco): P(win the envido) by tanto, position and the rival's visible card; P(win the mano) by my cards, rondas and the card on the table. Decide on expected points instead of rank thresholds.
- [ ] P2 Read the rival: the tanto said in the envido (or "son buenas") bounds the rival's cards; cards already played change what the best remaining card is worth.
- [x] P2 (note 0005: pimc family, +1.4% over odds and 63.4% head to head, promoted) Sampling search (PIMC): sample the rival's hidden cards consistent with what was said and played, play each sample out with the champion, pick the move with the best expected points.
- [ ] P1 Search the cantos without strategy fusion: information-set MCTS, or PIMC whose rollouts let the rival decide on the odds tables instead of its sampled cards (note 0005).
- [ ] P2 Model the opponent: weight the sampled deals by each opponent's own past moves, not the champion's (caller -5.1% in note 0005).
- [ ] P2 PIMC samples vs time: 32 vs 128 vs 512, and the time budget on a phone.
