# Ideas

Open ideas, best first. `- [ ]` open, `- [x]` done (cite the note), `- [-]` dropped (cite the note).
Each says what it changes, why we expect it to help, and how we'd see it.

- [x] P1 Tune the threshold family around the champion (mentiroso): its 9 params were set by hand. Note 0001: +18% win rate, kept and promoted.
- [ ] P1 A bluff-punishing baseline: a threshold bot that accepts truco wide and never folds to envido, so the pool stops rewarding constant bluffs (note 0001).
- [ ] P1 Heuristic v2, score awareness: falta envido and accepting the truco depend on the score (malas/buenas, how much the rival lacks). The threshold bots ignore it entirely.
- [ ] P1 Heuristic v2, card play: keep the best card for the third ronda after winning the first, play the cheapest winner second, and use the parda rules (7.6). Card order is a fixed rule today.
- [ ] P2 Read the rival: the tanto said in the envido (or "son buenas") bounds the rival's cards; cards already played change what the best remaining card is worth.
- [ ] P2 Sampling search (PIMC): sample the rival's hidden cards consistent with what was said and played, play each sample out with the champion, pick the move with the best expected points.
