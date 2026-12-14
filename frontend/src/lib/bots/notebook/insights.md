# Insights

Findings that held up, oldest first, each citing the note behind it.

- 2026-12-14. Against the presets, aggression pays: singing envido on any tanto, bluffing truco ~80% and accepting truco with a 5-7 wins 91% of partidos, 18 points over mentiroso (note 0001). The presets fold too often, so the pool needs bots that call bluffs before this says anything about humans.
- 2026-12-14. The champion's bluffing holds up against bots that call: 54.6% vs caller (accepts truco with anything) and 58.8% vs sheriff (note 0002).
- 2026-12-14. Counting rondas in the truco strength and playing the cheapest winner or a parda by ronda beats raw card thresholds by 7% of partidos, mostly against bots that call (note 0003). With better hand reading the tuned bluff rate halves.
- 2026-12-14. Win chances from the seen cards (tables.json) beat rank thresholds, but only by 1.3% of partidos once both are tuned (note 0004): the thresholds already encoded most of it. The tuned bars sit near pot odds for accepting truco (31% vs a 1/3 break-even), and well above them for envido (68%).
- 2026-12-14. Sampling search pays where a card is played (+1.4% over the pool, 63.4% head to head) and loses on answers to cantos (note 0005): most likely PIMC's known flaw, strategy fusion: in each sample the rollouts call and fold as if they could see the rival's cards.
