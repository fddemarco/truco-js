# Modo Fiesta (Party Mode)

A one-off game option that adds twists to a normal partido, in either rule mode and every format. This is the spec of what is built; the code cites its sections (§).

Every run is different: at the start the game draws a hidden deck of up to five **modificadores** from a seed, and one turns up each time the table crosses another 10 points. Some are powers to use once, some change the rules for a while, some hit the whole table at once. The engine stays the referee.

It is experimental, behind the `party` flag (`lib/flags.ts`), which is off.
Truco's is §1 to §10. Escoba and chinchón have their own on the same core (§11), and so has ¿Dónde está la bolita? (§12).

## 1. How a run works

### 1.1 When a modifier is revealed

- Let `c` be the two scores added up. Reveal _k_ (1 to 5) is due once `c >= 10·k`. With another target the step is `round(target / 3)`.
- It happens **at the next deal**, never inside a mano. The deal is what closes reclamos (11.7, 15.9), so nothing can undo a reveal.
- **One at a time:** a reveal that comes due while another modifier is in play waits for it to end (§1.3), and so does the second of a mano that crosses two thresholds.
- If the mano that crosses a threshold also ends the partido, nothing is revealed.
- A partido to 30 ends with `c` between 30 and 59, so a run has 2 to 5 modifiers: close games get more of them, on purpose.

The scores are added up because no team "earns" a reveal that way, and because swapping them (Al revés) doesn't change the sum.

### 1.2 The run's deck

- It is drawn as the game is created, with a `random.Random` of its own, before any card is dealt. So it is fair to both teams, and the deals are those of a normal game with the same seed.
- The table sees five face-down slots and nothing else, not even how rare the next one is.
- It **escalates**: the modifiers go from mild to strong with some noise, and a legendary is never in the first two slots.

### 1.3 Kinds of modifier

Each one is in play for a number of manos (`Modifier.manos`), counting the one dealt at its reveal, and then it is over. **Only one is in play at a time.** A mano of pica-pica counts as one, whatever its duelos.

| Kind | Lasts | Example |
| --- | --- | --- |
| **Instantáneo** | one mano: it happens at the reveal, or at the deal right after it | Al revés, Pasala |
| **Carga**, a one-use power | three manos to use it, or it is lost. Used, it ends with that mano (Ambos: once both are) | Robo, Espía |
| **Etapa**, a rule | three manos (Doble o nada: one) | Envido picante |

The core has a fourth kind, permanente, until the end of the partida: only escoba and chinchón use it (§11).

### 1.4 Who gets it

A modifier affects one **jugador**, one **equipo** or the whole **mesa**. For the first two, somebody receives it:

- **Sorteo** (the usual): one team, drawn with odds that favour the one behind. With `g` points between them, the team behind gets it with `0.5 + 0.02 · min(g, 20)`: 50% when level, 70% ten points behind, 90% from twenty.
- **Ambos:** each team gets one. Only Carta falsa.
- **Mesa:** everyone.

Any teammate can use the team's power; whoever does spends it.

## 2. Balancing

### 2.1 Power

Each modifier has a **power** from 1 to 5: how much it can swing the partido.

- For a modifier that favours its holder, power ≈ the holder's gain in win rate. Target scale:
  **1 power ≈ +4 percentage points** of win probability for the holder in a partido between equal
  bots, granted at a random point of the partido.
- For a Mesa modifier, power measures **chaos**: how much more often the team leading at the reveal
  goes on to lose than without it.
- Rarity follows power: común (1-2), rara (3), legendaria (4-5).

The numbers in the catalogue below are **estimates**: nobody has measured them yet (§6).

### 2.2 The run budget

The deck is drawn so its powers sum near a threshold `B` set by the table's **intensidad**:

| Intensidad       | `B` (5 modifiers) | Allowed range | Legendaries |
| ---------------- | ----------------- | ------------- | ----------- |
| Suave            | 8-11 (avg ~2)     | 8-11          | none        |
| Normal (default) | 11-14             | 11-14         | at most 1   |
| Caos             | 15-18             | 15-18         | at most 2   |

Drafting: sample 5 distinct modifiers from the pool, weighted by rarity per intensity (común /
rara / legendaria: Suave 4/1/1, Normal 3/2/1, Caos 1/3/3), filtered by format and mode;
accept if the sum is in range and the constraints hold;
retry (up to a few hundred tries, then a deterministic fallback). Constraints:

- No duplicates. At most one score-altering instant (Al revés, Robin Hood, Doble o nada).
- At most two stages, so a run mixes rules with powers.
- Modifiers about partners or señas are drawn only where there are partners.

### 2.3 Fairness between teams

1. **Symmetric rules.** No rule names a fixed team or seat. The sorteo depends only on the score
   gap, and the deck is drawn before the first deal. Both teams have the same chances before the
   partido starts.
2. **Comeback, not a coin flip.** The sorteo leans to the trailing team, so modifiers pull close
   partidos apart less and lopsided ones back together more. The leader still gets one now and
   then (at least 10% of the time), so powers never become a pure handicap.
3. **Edge ledger.** Each grant adds its power to the receiving team's ledger (Ambos adds to both,
   Mesa to neither). While one team's ledger is more than **6** ahead of the other's, the sorteo
   goes back to 50/50, so a team that keeps trailing can't snowball on powers alone.
4. **Score swings are capped.** Al revés moves each score by at most 5 points (§4.3), and Robin Hood
   by 3.

## 3. The catalogue

Names are UI copy, in Spanish and English (`frontend/src/lib/party/catalog.ts`). P = power. Grant: S = sorteo (one team, drawn, favouring the trailing
team), A = ambos (both teams), M = Mesa.

### 3.1 Jugador: one player's hand or one target

| #   | Modificador                      | Kind        | P   | Grant | Effect                                                                                                                  |
| --- | -------------------------------- | ----------- | --- | ----- | ----------------------------------------------------------------------------------------------------------------------- |
| 1   | **Robo** (Steal)                 | Carga       | 4   | S     | Pick one of your unplayed cards and swap it with a **random** unplayed card of a rival you choose.                      |
| 2   | **Cambio** (Replace)             | Carga       | 2   | S     | Discard one of your unplayed cards and draw a new one from the undealt deck.                                            |
| 3   | **Comodín blanco** (White Joker) | Carga       | 2   | S     | One of your cards becomes a card **of the suit you choose**; its number is drawn from the undealt cards of that suit.   |
| 4   | **Comodín negro** (Black Joker)  | Carga       | 3   | S     | One of your cards becomes a card **of the number you choose**; its suit is drawn from the undealt cards of that number. |
| 5   | **Barajar de nuevo** (Redraw)    | Carga       | 3   | S     | A rival you choose returns their whole hand and draws three new cards.                                                  |
| 6   | **Espía** (Peek)                 | Carga       | 2   | S     | See one random unplayed card of a rival you choose (only you).                                                          |
| 7   | **Ancho asegurado** (Blessing)   | Instantáneo | 3   | S     | At the next deal one player of the team (the one closest to mano) is dealt one card of truco rank ≥ the 3s.             |
| 8   | **Mudo** (Gag)                   | Carga       | 2   | S     | A rival you choose can't sing envido, real envido or falta envido this mano (answers are still allowed).                |
| 9   | **Carta oculta** (Hidden card)   | Carga       | 1   | S     | Play one card face-down; it is turned up when the ronda closes, so the players after you play blind.                    |

### 3.2 Equipo: the whole team

| #   | Modificador                          | Kind  | P   | Grant | Effect                                                                                                                                                                           |
| --- | ------------------------------------ | ----- | --- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 10  | **Rebobinar** (Rewind)               | Carga | 3   | S     | Right after your team loses a ronda (not the one that decides the mano), take it back: those cards return to their hands and the ronda is played again. Cantos and envido stand. |
| 11  | **Pase entre socios** (Partner swap) | Carga | 2   | S     | Two teammates swap one card each, each choosing what they give. Partner formats only.                                                                                            |
| 12  | **Escudo** (Shield)                  | Carga | 2   | S     | Out of the draw (§9). Cancel one rival power aimed at your team (offered when it is used).                                                                                       |
| 13  | **Seguro de truco** (Insurance)      | Carga | 2   | S     | Once, your team's no quiero to a truco, retruco or vale cuatro costs nothing.                                                                                                    |
| 14  | **Tanto mágico** (Magic tanto)       | Carga | 2   | S     | +3 to your team's tantos for this mano's envido. Announced to the table when used; use before the envido is resolved.                                                            |
| 15  | **Truco cargado** (Loaded truco)     | Carga | 2   | S     | The next truco chain your team starts this mano is worth +1 at every level, querido or not.                                                                                      |
| 16  | **Señas claras** (Clear signals)     | Etapa | 1   | S     | In strict mode, your team's señas are always noticed by partners and never leaked to rivals. Partner formats only.                                                                  |

### 3.3 Mesa: everyone at the table

| #   | Modificador                          | Kind          | P   | Grant | Effect                                                                                                                                                                 |
| --- | ------------------------------------ | ------------- | --- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 17  | **Carta trucha** (Fake card, debuff) | Etapa         | 2   | M     | While in play, each dealt card has a 10% chance of being _trucha_: its holder sees a fake face. Its real face is revealed when it is played.                           |
| 18  | **Al revés** (Reverse)               | Instantáneo   | 4   | M     | The scores swap, but no score moves more than 5 points: a gap of up to 5 swaps exactly, a wider one closes by 10 (each team moves 5).                                  |
| 19  | **Robin Hood**                       | Instantáneo   | 2   | M     | The leading team gives up to 3 points to the trailing one, at most down to a tie.                                                                               |
| 20  | **Doble o nada** (Double or nothing) | Etapa, 1 mano | 3   | M     | The next mano's points count double, except falta envido.                                                                                                              |
| 21  | **Envido picante** (Spicy envido)    | Etapa         | 2   | M     | Envido and real envido are worth double (falta envido unchanged).                                                                                                      |
| 22  | **Truco caro** (Pricey truco)        | Etapa         | 2   | M     | Every truco level is worth one more: truco 3, retruco 4, vale cuatro 5 (no quiero follows: the level below).                                                           |
| 23  | **Jerarquía al revés** (Upside down) | Etapa         | 3   | M     | The truco ranks of Anexo A are reversed: the 4s are the best cards, the ancho de espadas the worst. Envido is unchanged.                                               |
| 24  | **Muerte súbita** (Sudden death)     | Etapa         | 2   | M     | Each mano is a single ronda (everyone plays one card of three). Envido as usual.                                                                                       |
| 25  | **Cuatro cartas** (Four cards)       | Etapa         | 2   | M     | Four cards are dealt; three rondas are played, so one card stays in hand. Tanto from the best two of four.                                                             |
| 26  | **Flor**                             | Etapa         | 2   | M     | Flor is in play (three of one suit), in a simplified form, with the **mega flor** jackpot: see §4.4.                                                                   |
| 27  | **Pasala** (Pass it)                 | Instantáneo   | 2   | M     | At the next deal, before anyone acts, everyone passes one card of their choice to the player on their right.                                                           |
| 28  | **Boca arriba** (Face up)            | Etapa         | 2   | M     | After each deal, every player's lowest truco card is shown face up to the whole table.                                                                                 |
| 29  | **Carta falsa** (Fake card, buff)    | Carga         | 2-3 | A     | Each team gets one: its holder picks the face one of their cards shows. Rivals may challenge it. Two variants, débil (envido) and fuerte (envido and truco): see §4.6. |
| 30  | **Silencio** (Silence)               | Etapa         | 1   | M     | No señas. Partner formats only.                                                                                                                                        |

Format notes: in **pica-pica** (1 v 1) Pase entre socios, Señas claras and Silencio are never drawn;
rival targeting is automatic. Pasala isn't drawn where manos redondas and pica-pica alternate: its duelos have no one on the right. In the **reglamento** format's pica-pica manos, a player's powers
target the rival of their current duelo, and stages apply to every duelo of the mano.

## 4. Interactions with the rules

### 4.1 Timing of powers

- A power is the action `usar_poder`, with the modifier and what it still needs: a card, a target, a number, a suit. The engine offers it only when it can do something.
- It is legal **on your own turn to play a card**, once per player per ronda, in both modes. Like a seña, it doesn't pass the turn. Never while a canto waits for an answer or the envido is being declared.
- **Reactions:** a power that needs another player's choice makes that seat the only one to act, with only the reaction's moves (`usar_poder` or `pasar`). Rebobinar is offered after the team loses a ronda that doesn't decide the mano, Pase entre socios asks the partner for a card, and Pasala asks every seat for one at the deal.

### 4.2 Envido

- A power that changes a hand changes the tanto only while the envido is open. The tanto that counts is the one held when the envido is settled (strict) or declared (interactive), and reclamos (11.7) are judged on it.
- **Falta envido is never multiplied** (Doble o nada, Envido picante).
- Tanto mágico is public: the table hears "+3". The raised tanto can be declared, and a reclamo checks it against the cards plus 3.
- Mudo stops its target from _starting_ an envido, but not from raising one they answer.

### 4.3 Truco and the score

- What a rule adds goes over the table's own points per chain, so custom scoring keeps working. Points still stop at the target.
- Al revés: with a gap `g`, the leader loses `min(g, 5)` and the other team gains it. 12-9 becomes 9-12, and 25-5 becomes 20-10. Malas, buenas and the pica-pica follow the new scores from the next deal.
- Muerte súbita: a parda in the only ronda goes to the mano.

### 4.4 Flor (not in the reglamento, 1.6)

- It is scored at the deal: 3 points for three cards of one suit, and there is no envido in that mano. With flores on both teams the best one wins, and the closest to the mano on a tie. There is no contraflor.
- **Mega flor:** when every player of a team has one, 6 points instead of 3. Only with partners.
- It isn't drawn at a table that already plays with flor, which has its cantos ([truco-variants.md](truco-variants.md)).

### 4.5 Cards and the deck

- Powers that make cards draw only from the **undealt** ones, so no card is ever twice. A card that leaves a hand (Cambio, Barajar de nuevo) is out of the mano.
- **Carta trucha:** the fake face belongs to the card, so it travels with Robo or Pasala. Its holder plays it by that face, and the ronda is judged on the real one. The envido counts the real cards, and nobody is sanctioned for declaring the tanto they saw.

### 4.6 Carta falsa: bluffing with a fake card

Its holder chooses it, unlike a trucha. Each team gets one, and any teammate may use it: one of your cards, and any face that isn't in your hand or on the table.

- **Débil:** the face counts only for the envido. **Fuerte:** for the envido and the truco.
- The table knows how many fakes each team holds, not which card or whose.
- **"¡Es falsa!"** (`desafiar`): once a mano per team, at a rival who has played a card, or at any of them once the envido is querido.
- Caught, the card counts as its real face from then on, the envido and the rondas are judged again, and the challenger's team scores the sanction: 1 with the débil, 2 with the fuerte. Missed, the challenged team scores it.
- A reclamo can catch it too, since the cards shown are the real ones.

### 4.7 Information

Each seat's view has only what that seat may know: Espía's card only for the spy, the cards that Robo moved only for the two players, and a trucha's fake face only for its holder. Spectators see no hands, as in any game.

## 5. Bots

- **Server bots** use a power only with a rule in `backend/app/bots/party.py`: one simple heuristic each. They see what a person in their seat sees, fake faces included.
- **Browser bots** play too, with the server's bot behind them (ADR 0010): it answers reactions, decides on powers and plays the manos that the strict sim would misjudge (`ManoParty.by_the_book`).
- The champion's hints and whispers are off.

## 6. Not measured yet

The powers of §3 are guesses. To measure one: the same partidos twice, with the modifier given to a team at a random score and without it. The difference in its win rate, divided by 4 points, is its power. For a mesa modifier, how often the team ahead at the reveal goes on to lose. The sorteo's curve (§1.4) could be tuned with the same runs.

## 7. How it is built

- **Engine** (`backend/app/truco/party/`): `run.py` has the deck, the reveals and the sorteo; `mano.py` what a `Contest` asks during a mano; `modifiers/` a class per modifier, registered with `@register`. The draft, the legal moves, the API's catalogue and the views pick it up. How to add one: `.claude/rules/party.md`.
- **API:** `party` in the create request, `GameView.party`, the action `usar_poder` and its events ([api.md](api.md#modo-fiesta-party-mode)).
- A run is part of the saved game, so games in progress must keep loading after a change: what was in play in one saved before §1.3 ends at its next deal.

## 8. Edge cases

- **An unused power** is lost when its manos are over.
- **Carta falsa challenged after a Robo moved it:** the sanction goes by the team that set the face.
- **Barajar de nuevo after an envido querido:** the envido stands.
- **Jerarquía al revés:** equal ranks are still pardas (7).
- **Al revés with a team one point short:** nobody reaches the target through it.
- **Pica-pica manos of the reglamento:** a power reaches only the rival of the current duelo, and is used by whichever teammate is in one.
- **Someone leaves during a reaction:** it is a turn like any other, and the table ends it as any game (ADR 0007).

## 9. Decisions

By the project's owner, on 2026-12-15:

1. **Trigger:** every 10 points of the two scores added up (§1.1).
2. **Grants:** a draw that leans to the team behind (§1.4, §2.3).
3. **Al revés:** a swap, of 5 points per score at most (§4.3).
4. **Rebobinar:** undoes the last ronda (§3.2).
5. **Fake cards:** two modifiers. Carta trucha is the bad one (its holder doesn't know), and Carta falsa the good one (§4.6).
6. **The deck stays hidden:** five face-down slots, nothing more (§1.2).
7. **Flor:** simplified, with the mega flor (§4.4).

And after playing it:

8. **Both rule modes,** not only the strict one.
9. **A limited number of manos, and no stacking** (2026-12-23, §1.3): powers piled up until the partido ended, and rules stayed until another replaced them. So **Escudo is out of the draw** (`Modifier.drawn`): there is never a rival power beside it to stop. Its code stays for the games saved with one.
10. **The table says what is in play, who has it and for how long,** and why behind a small question mark (§10).

Assumed, and never asked: that Carta falsa reaches both teams, the sanctions of §4.6, and the curve of the sorteo.

## 10. At the table

- It is a button on the setup screens, off by default.
- A panel under the score (a strip on a phone, which opens with a tap) shows the modifier in play: its name, what it does, who has it, a dot for each mano it has left, and its button when its power can be used, or else what is going on with it. Under it are the ones already over, the slots face down and when the next turns up.
- The question mark says why that team got it: the score at the sorteo and its chance.
- A marker reads three ways: its **shape** is the audience (circle a player, shield a team, hexagon the table), its **icon** the meaning, and its **colour** the power (1 slate, 2 emerald, 3 sky, 4 violet, 5 gold).
- Using a power asks only for what it still needs. A reaction opens a dialog for whoever answers. A reveal is shown big over the table for a moment.
- A card that a power touched smokes in the power's colour, red once caught as a fake. Its owner sees a carta falsa's face in its corner.

## 11. Escoba and chinchón

Both card games have Modo Fiesta too, on the same run as truco's. `backend/app/party/core.py` is
the shared core: the kinds, scopes, grants and intensities, the draft by power budget (§2.2),
the biased sorteo with its edge ledger (§2.3) and the reveal schedule. Truco's run
(`app/truco/party/run.py`) drafts through it, and each card game keeps its catalogue and run
beside its engine (`app/escoba/party.py`, `app/chinchon/party.py`). There are no charges or
powers to use: every modifier is a rule (etapa or permanente) or happens at once (instantáneo),
so the tables need no picker and server bots play it as they are. Browser bots don't play it yet:
they sit as the difícil level, and the Modo Fiesta menu says so.

- **When:** at the deal, as truco. Escoba reveals one every `target / 3` combined points (5, 7 or
  10). Chinchón has no shared score to count, so it reveals one every two hands played.
- **Who:** a mesa modifier is everyone's. An equipo or jugador one goes by sorteo to a side
  (escoba: a team; chinchón: a seat still in), the last one more often (`trailing_odds` of the gap
  in points, chinchón's in fives).
- **Stages:** at most one rule at a time; it lasts until the next stage, or one hand for the short
  ones (Doble o nada, Pozo cerrado). Up to three stages a run.

| Escoba          | Kind        | Power | What it does                                                         |
| --------------- | ----------- | ----- | -------------------------------------------------------------------- |
| Escoba doble    | etapa       | 2     | every escoba is worth two points                                     |
| Fiebre de oro   | etapa       | 2     | the oros and the siete de oro are worth two each                     |
| Doble o nada    | etapa (1)   | 3     | the next hand's points count double                                  |
| A la vista      | etapa       | 2     | every hand is played face up (`open_hands` in the view)              |
| El resto es mío | permanente  | 2     | the cards left at the end go to this team (sorteo)                   |
| Propina         | instantáneo | 1     | this team scores one point, never the winning one (sorteo)           |
| Al revés        | instantáneo | 4     | the leader and the last swap scores, none moving more than five      |
| Robin Hood      | instantáneo | 2     | the leader gives the last two points, never past its own score       |

| Chinchón     | Kind        | Power | What it does                                                              |
| ------------ | ----------- | ----- | ------------------------------------------------------------------------- |
| Corte libre  | etapa       | 3     | a cut may leave up to ten loose points                                    |
| Menos veinte | etapa       | 2     | a cut with nothing loose scores −20                                       |
| Pozo cerrado | etapa (1)   | 2     | for one hand nobody takes from the pozo                                   |
| Mazo corto   | etapa       | 1     | the pozo never becomes the mazo: the hand ends when the mazo runs out     |
| Doble o nada | etapa (1)   | 3     | the next hand's points count double (a menos diez too)                    |
| Borrón       | instantáneo | 3     | this player's score drops by ten, never below 0 (sorteo)                  |
| Al revés     | instantáneo | 4     | the most and the fewest points still in swap, none moving more than 15    |
| Segunda vida | permanente  | 3     | once, past the limit, this player comes back as with the reenganche (sorteo) |

The API takes `party` on `POST /api/escoba` and `POST /api/chinchon` (as truco's), and the
views carry `party` (`TablePartyView`: the deck's slots, what was revealed and to whom, the
progress and the next reveal, the stage and its hands left, the permanents) and the
`modificador` events (`power`; escoba's `team`, chinchón's `seat`). At the table a strip beside
the score shows the deck on truco's markers, a tap lists what each one does, and a reveal shows
the modifier big for a moment (`PartyReveal`, shared with truco). Tests:
`backend/tests/{escoba,chinchon}/test_party.py` (every modifier's rule, whole partidas at every
intensity), `tests/test_party_core.py` and the API tests.

## 12. ¿Dónde está la bolita?

The cup game has a Modo Fiesta of its own, in the browser only (it has no server, ADR 0013) and
without the shared core: there are no sides to balance and no score to reveal by. Its surprises
happen inside a shuffle, and its rules are B7 of `docs/reglamento-bolita.md`: six surprises from a
deck (more balls, colours that change, a spilled beer, a cup kicked away, one more cup, a
blackout), none in the first round and up to three at once later. They are part of the round, fixed
before the first move, and never touch a cup with a ball, so the game can still always be won by
watching. Code in `frontend/src/lib/bolita/party.ts`; tests in `bolita.test.ts` and
`BolitaTable.test.ts`.
