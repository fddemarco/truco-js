# Insights

Findings that held up, oldest first, each citing the note behind it.

- 2026-12-14. Against the presets, aggression pays: singing envido on any tanto, bluffing truco ~80% and accepting truco with a 5-7 wins 91% of partidos, 18 points over mentiroso (note 0001). The presets fold too often, so the pool needs bots that call bluffs before this says anything about humans.
- 2026-12-14. The champion's bluffing holds up against bots that call: 54.6% vs caller (accepts truco with anything) and 58.8% vs sheriff (note 0002).
- 2026-12-14. Counting rondas in the truco strength and playing the cheapest winner or a parda by ronda beats raw card thresholds by 7% of partidos, mostly against bots that call (note 0003). With better hand reading the tuned bluff rate halves.
- 2026-12-14. Win chances from the seen cards (tables.json) beat rank thresholds, but only by 1.3% of partidos once both are tuned (note 0004): the thresholds already encoded most of it. The tuned bars sit near pot odds for accepting truco (31% vs a 1/3 break-even), and well above them for envido (68%).
- 2026-12-14. Sampling search pays where a card is played (+1.4% over the pool, 63.4% head to head) and loses on answers to cantos (note 0005): most likely PIMC's known flaw, strategy fusion: in each sample the rollouts call and fold as if they could see the rival's cards.
- 2026-12-14. Correction to note 0005's guess: search loses on answers to cantos because of the rival model inside the rollouts, not strategy fusion or beliefs (note 0006). Raises cost two thirds of the loss (the odds bot in the rollouts folds to them), and weighting the deals by the rival's moves changes nothing.
- 2026-12-14. More samples stop paying between 128 and 512 (notes 0007, 0008): 32 lose 0.9%, 512 win +0.7% +/- 0.8 at 3x the time.
- 2026-12-14. The rival's cantos are worth more than any search so far, if the tables learn them from many singers (notes 0009-0011). Built from self-play, the cantos-aware tables read every rival as the bot itself and lose 7% even retuned; built from eight pool bots, the same bot wins 65% head to head against odds-tuned-1 and 54% against the PIMC champion, at 0.003 ms per decision.
- 2026-12-14. Search inherits its rival model's blind spots (notes 0012, 0013): with the cantos-aware bot in the rollouts, searching cantos sings into a rival that folds (-11.7%), and searching cards only gains +0.7%, winning against strong bots and losing against simple ones.
- 2026-12-14. What a canto means depends on who sings it (note 0014): adding the champion to the bots that build tables2 made it better against strong bots and worse against simple ones, a 1.1% net loss over the pool. The pool's mix is a choice about who we expect to play.
