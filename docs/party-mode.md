# Modo Fiesta (Party Mode): design plan

Status: **built**: the engine with 30 modifiers in the draw (Escudo is out, §9), the API, server
bots and the UI, in both rule modes (what is built is in §10). The project owner's decisions on the first round of questions are in §9.

Modo Fiesta is a one-off game option (never in tournaments) that adds twists to a normal partido.
Every run is different: at the start the game draws a hidden deck of up to five **modificadores**
from a seed, and one is revealed each time the table crosses another 10 points. Some are powers
a player or team can use once, some change the rules for a while, some hit the whole table at once.

The engine stays the referee. Modifiers are rules like any other: pure Python in
`backend/app/truco/`, tested in both rule modes, and seen by bots through the same per-seat view as
humans.

## 1. How a run works

### 1.1 When a modifier is revealed

- Let `c = score[0] + score[1]` be the **combined score**. Reveal _k_ (k = 1..5) happens the first
  time `c >= 10·k`.
- The reveal happens **at the next deal**, never inside a mano. Scores only change when a mano
  closes (`Match._close_hand`), and the deal is already the cut that closes reclamos (11.7, 15.9),
  so a reveal can never be undone by a reclamo that rescores the last mano.
- **One at a time**: a reveal that comes due while another modifier is in play waits for it to
  end (§1.3), and so does the second of a mano that crosses two thresholds (a querido falta
  envido can). Between server bots, partidos a 30 still see four or five reveals (120 played:
  one saw three).
- If the mano that crosses a threshold also ends the partido, nothing is revealed.
- A partido a 30 ends with `c` between 30 and 59, so a run sees **2 to 5** modifiers: 2 only in a
  30-0 or 30-1 shutout, 5 in a close game. Close games get more chaos, which is the point.
- With another target (`Scoring.target`, 10 to 60) the step is `round(target / 3)`, still capped at
  five reveals.

Why the combined score and not each team's own score: it gives exactly the "every 10 points, at
most 5" that was asked for at 30 points, and it is symmetric (no team "earns" a reveal). It also
has a nice property: **swapping the scores (Al revés) doesn't change `c`**, so no modifier can
re-trigger or skip a reveal.

### 1.2 The run's deck

At game creation the server draws the run's five modifiers (the **mazo de la fiesta**) with a
dedicated `random.Random(party_seed)`, separate from `Match.rng`, so deals stay identical to a
non-party game with the same seed and the golden games don't move.

- The deck is drawn before any card is dealt and without knowing which team will lead, so it is
  fair _ex ante_.
- The table sees five face-down slots from the start and nothing else: not the next modifier,
  not even its rarity, until it is revealed.
- The deck **escalates**: modifiers are sorted by power with a little jitter, so the first reveals
  are milder and the late ones (in close games) are spicier. A legendary (power 4-5) is never in
  slots 1-2.

### 1.3 Kinds of modifier

Every modifier is in play for a number of manos (`Modifier.manos`), counting the one dealt at its
reveal, and then it is over. **Only one is in play at a time**, so they never stack.

| Kind                      | Lasts                                                                                                      | Example                            |
| ------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| **Instantáneo** (instant) | Happens once, at the reveal (or at the deal right after it): one mano                                      | Al revés, Pasala                   |
| **Carga** (charge)        | A one-use power: three manos to use it, or it is lost. Used, it ends with that mano (Ambos: once both are) | Robo, Espía                        |
| **Etapa** (stage)         | A rule change for three manos (Doble o nada: one)                                                          | Envido picante, Jerarquía al revés |

A mano of the reglamento's pica-pica counts as one, whatever its duelos. (The shared core has a
fourth kind, permanente, until the end of the partida, which only escoba and chinchón use: §11.)

### 1.4 Who gets it (grants)

Scope says _who a modifier affects_: one **jugador**, one **equipo**, or the whole **mesa**.
For player and team modifiers, the grant rule says _who receives it_:

- **Sorteo** (a biased draw, the default for player and team modifiers): one team receives it,
  drawn at random with odds that favour the trailing team. With a gap of `g` points the trailing
  team receives it with probability `p = 0.5 + 0.02 · min(g, 20)`: 50% when tied, 70% ten points
  behind, 90% twenty or more behind.
- **Ambos** (both teams): each team receives one copy. Only Carta falsa uses it.
- **Mesa**: applies to everyone.

A team charge can be used by any teammate (the first to use it spends it), so seat order inside a
team doesn't matter. A "player" charge is still held by the team, but it acts on one player's hand
(the user's) or targets one rival.

## 2. Balancing

### 2.1 Power

Each modifier has a **power** from 1 to 5: how much it can swing the partido.

- For a modifier that favours its holder, power ≈ the holder's gain in win rate. Target scale:
  **1 power ≈ +4 percentage points** of win probability for the holder in a partido between equal
  bots, granted at a random point of the partido.
- For a Mesa modifier, power measures **chaos**: how much more often the team leading at the reveal
  goes on to lose than without it.
- Rarity follows power: común (1-2), rara (3), legendaria (4-5).

The numbers in the catalogue below are **estimates**. Phase 0 measures them (§6) and rounds to the
closest integer.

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
- Formats: modifiers about partners or señas only in parejas, redonda and reglamento.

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

## 3. The catalogue (30 modifiers)

Names are UI copy, shown in Spanish and English (`frontend/src/lib/messages/`); the game terms
inside them stay in Spanish. P = power. Grant: S = sorteo (one team, drawn, favouring the trailing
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
| 16  | **Señas claras** (Clear signals)     | Etapa | 1   | S     | Strict mode: your team's señas are always noticed by partners and never leaked to rivals. Partner formats only.                                                                  |

### 3.3 Mesa: everyone at the table

| #   | Modificador                          | Kind          | P   | Grant | Effect                                                                                                                                                                 |
| --- | ------------------------------------ | ------------- | --- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 17  | **Carta trucha** (Fake card, debuff) | Etapa         | 2   | M     | While in play, each dealt card has a 10% chance of being _trucha_: its holder sees a fake face. Its real face is revealed when it is played.                           |
| 18  | **Al revés** (Reverse)               | Instantáneo   | 4   | M     | The scores swap, but no score moves more than 5 points: a gap of up to 5 swaps exactly, a wider one closes by 10 (each team moves 5).                                  |
| 19  | **Robin Hood**                       | Instantáneo   | 2   | M     | The leading team gives 3 points to the trailing one (never past the leader's score, never to the target).                                                              |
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

Sum of powers: 67, mean 2.2. A Normal run (`B = 12`) averages 2.4 per modifier, so it leans a
little towards the stronger half of the pool.

Format notes: in **pica-pica** (1 v 1) Pase entre socios, Señas claras and Silencio are never drawn;
rival targeting is automatic. In the **reglamento** format's pica-pica manos, a player's powers
target the rival of their current duelo, and stages apply to every duelo of the mano.

## 4. Interactions with the rules

### 4.1 Timing of powers

- A power is used with a new action, `ActionKind.PODER` (`"usar_poder"`), carrying the modifier, the
  card (if any) and the target seat (if any). In strict mode it is legal **on your own turn, in
  `Phase.PLAYING`**, at most one per player per ronda, and like a seña it doesn't pass the turn. Never while a
  canto waits for an answer or while the envido is declared.
- Interactive mode uses the same window in v1: powers are not cantos, so there are no powers out of
  turn, nothing to objetar and nothing to pardon. The engine validates every use.
- Reactions (Escudo, Rebobinar) need a short new phase, `Phase.REACTING`: the engine stops, offers
  the holder `usar_poder` or `pasar`, and resumes. It goes through `Contest._enter` like the other
  transitions and gets its own row in `docs/state-machine.md`. With no holder, there is no stop.
- A charge is offered only when it can do something: Robo needs a rival with an unplayed card,
  Comodín negro needs an undealt card of that number, and so on.

### 4.2 Envido

- Hand-changing powers (Robo, Cambio, comodines, Barajar de nuevo, Pase entre socios, Pasala) change
  the tanto only while the envido is still open. The engine snapshots each hand's tanto **when the
  envido is resolved** (strict: the moment it is querido) **or declared** (interactive: the hand when
  the player says their number). Reclamos (11.7) are judged on that snapshot.
- Envido can only be sung in the first ronda (11.2), so changing a hand later can't buy an envido.
- **Falta envido is never multiplied** (Doble o nada, Envido picante). With both teams in malas it
  still decides the partido (B.3); with Al revés having moved the scores, "what the leader lacks"
  uses the scores at the moment it is querido, as today.
- Tanto mágico is public: the table hears "+3" when it is used, so "son buenas" (11.5) keeps working.

### 4.3 Truco and the score

- Doubling and Truco caro go through `Scoring`, as extra per-mano multipliers over the configured
  chains, so custom scoring and the reglamento defaults both keep working.
- Points are still capped at the target (`Scoring.capped`); a mano can't overshoot 30.
- Al revés: with a gap `g`, the leader loses `min(g, 5)` and the trailing team gains `min(g, 5)`.
  So 12-9 becomes 9-12, while 25-5 becomes 20-10. Both scores move by the same amount, so the
  combined score and the reveals are unaffected. Malas and buenas follow the new scores, and
  pica-pica alternation (15.1) is re-evaluated from them at the next deal.
- Robin Hood can't hand the trailing team the partido: it stops at target − 1 and at the leader's
  score.
- Muerte súbita: a parda in the single ronda goes to the mano, as a mano of three pardas does (7).

### 4.4 Flor (not in the reglamento, 1.6)

The reglamento plays without flor, so this is the one modifier that adds a canto family. A minimal
version for the party: with three cards of one suit you **must** say "flor" on your first turn (an
automatic event in strict mode), which is worth 3 points and cancels the envido for the whole table
this mano. Two flores on rival teams: the higher flor (the tanto of three cards + 20) scores 3, the
mano wins ties. No contraflor in v1. A table that already plays with flor
([truco-variants.md](truco-variants.md)) has its cantos, so this modifier isn't drawn there.

**Mega flor**: when every player of a team holds a flor in the same mano, the team scores 6 instead
of 3 and the table gets a jackpot animation. It can only happen with partners (in pica-pica a single
flor is just a flor), and it is rare on purpose: a hand is a flor about 5% of the time, so a mega
flor is about 1 mano in 400 for a given team in parejas and 1 in 9,000 in 3 v 3. It is the moment people tell their
friends about, not a strategy. (The other reading, every player of a team having had a flor at some
point of the partido, would trigger in most long party games, so it would be a weaker, more
frequent bonus; easy to switch to if wanted.)

Flor is the costliest modifier to build (new events, a new reclamo case in interactive mode), so it
ships in the second batch.

### 4.5 Cards and the deck

- Powers that create cards (Cambio, comodines, Barajar de nuevo, Ancho asegurado) draw only from the
  **undealt** cards, so the deck never holds duplicates. `Contest` keeps the undealt deck from the
  deal (3 v 3: 22 cards left, 1 v 1: 34; Cuatro cartas in 3 v 3: 16).
- Cards that leave a hand (Cambio, Barajar de nuevo) are out of the mano; they don't return to the
  deck.
- **Carta trucha**: the fake face is drawn from cards not in its holder's hand. It belongs to the
  card, so it travels with Robo or Pasala. The holder plays it by its fake face; when it lands, the
  real face is shown and the ronda is judged on it. Envido uses the real cards: a player who
  declares the tanto they see is never sanctioned for a mismatch the engine caused, and the points go
  to the real winner.

### 4.6 Carta falsa: bluffing with a fake card

Carta trucha (17) is the debuff: its holder doesn't know. Carta falsa (29) is the buff: its holder
chooses.

- When revealed, each team receives one. Any teammate may use it on their turn: pick one of your
  unplayed cards and the face it will show. The table is told that a carta falsa is in play in
  that team, but not whose card or which one.
- **Débil** (power 2): the fake face counts only for the envido. Its holder declares (interactive)
  or is resolved (strict) with the tanto of the fake face. Once a tanto has been said, any rival may
  say **"¡Es falsa!"** naming one card of that player.
- **Fuerte** (power 3): the fake face counts for the envido and the truco: played, it beats what the
  fake face beats. Any rival may challenge any card of that player at any time after it is played,
  until the next deal.
- **Resolving a challenge**: the named card is turned over.
  - Right: the card counts as its real face from then on. The engine judges again every ronda it
    took part in and, if needed, the envido (the same rescoring a reclamo does,
    `Match._rescore_last_hand`), and the faker's team pays a sanction.
  - Wrong: the challenger's team pays the sanction.
  - Sanction: 1 point with débil, 2 with fuerte, taken from the team's score (never below 0).
- A challenge after the mano closes rescores it like a reclamo (11.7); the deal closes it. In strict
  mode, rivals get a challenge stop (`Phase.REACTING`) right after a tanto is said or a suspicious
  card is played, so bots and humans get the same chance.
- One challenge per rival team per carta falsa, so the table can't just challenge everything.

### 4.7 Information

Every power that moves cards reveals something: after Robo the rival knows one card you held (the
one they received) and you know one of theirs. Each seat's view (`app/games/views.py`) carries only
what that seat may know: Espía's card only for the spy, a stolen card's identity only for the two
players involved, the trucha's fake face only for its holder. Spectators see everything, as now.

## 5. Bots

- **Server bots** (`app/bots/strategy.py`, both modes) play party games in v1. A new
  `app/bots/party.py` adds `choose_power(...)` with one simple heuristic per charge, for example:
  Robo when the bot's best card is below a 2 and before its first card; Cambio on its lowest card if
  that is a 4-6 non-envido card; Comodín negro asking for a 1 (half the time an ancho); Espía at once;
  Escudo always; Rebobinar when the lost ronda left the bot with a card that beats the winner;
  Carta falsa on a card whose fake face would turn a losing tanto into a winning one; challenge a
  carta falsa when what that player showed is unlikely given the cards the bot has seen. Stage
  rules reach the strategy through party-aware helpers (`rank(card)` under Jerarquía al revés, tanto
  with four cards or flor) instead of `Card.rank` directly.
- Bots never see more than a human in their seat: their input is built from the same per-seat view
  (fake faces included).
- **Client-side bots** (the champion, rated bots, team bots) play party games with the server's bot
  behind them (`docs/adr/0010-client-side-bots-play-every-mode.md`). The server's bot answers
  reactions, decides on powers, and plays the manos the strict sim would misjudge
  (`ManoParty.by_the_book`: a changed `rank`, `tanto` or `hand_winner`, a fake or hidden card) or
  can't replay. The browser plays the rest by the reglamento.
- Assisted mode and the champion's whispers are off in party games.

## 6. Measuring power (Phase 0)

`experiments/party_power.py` (Python engine, server bots, like `experiments/win_rates.py`):

- For each player or team modifier: duplicate partidos on the same seeds, with the modifier granted
  to team A at a random combined score, then the same deals with it granted to nobody. The
  difference in A's win rate, divided by 4 points, is its power.
- For each Mesa modifier: how often the team leading at the reveal loses the partido, with and
  without it.
- Also checks every modifier ends every game (thousands of random partidos with random modifiers, no
  exception, no stuck table) and prints a table to paste into §3. Each run's numbers are noted in
  `frontend/src/lib/bots/notebook/` like the bot lab's.

## 7. Implementation outline

### Phase 1: engine (`backend/app/truco/`)

- `party.py`: `Modifier` (id, scope, kind, power, grant, formats, modes), `CATALOGUE`, `draft(seed,
config, intensity) -> list[str]`, `PartyRun` (deck, next reveal, revealed, charges per team, active
  stage, permanents, edge ledger) and the hooks below. No web or DB imports (so Pyodide keeps working
  and `tests/test_local.py` stays green).
- `GameConfig.party: PartySetup | None` (intensity, grant mode, an allowlist of modifiers). `None`
  means a normal game, and every existing test and golden game must be untouched by it.
- `Match`: holds the `PartyRun`; `_deal` reveals pending modifiers, applies instants and dealing
  effects (Pasala, Ancho asegurado, Cuatro cartas, Boca arriba, truchas), and passes the active rules
  to the `Contest`.
- `Contest`: the undealt deck; `replace_card(seat, old, new)`; tanto snapshots; `PODER` in
  `actions_for`/`apply`; `Phase.REACTING`; a `rank` and `points` hook for stage rules.
- `scoring.py`: per-mano multipliers on top of the configured chains.
- `codes.py`: no codes for powers (the server's bot decides on them for client bots).
- Tests: `backend/tests/truco/test_party.py`, one test class per modifier, in strict and
  interactive mode, citing the rules each touches (11.x envido, 12 truco, 7 pardas, 1.4 malas). Draft
  tests: in budget, constraints hold, same seed same deck, the deck doesn't depend on seats.

### Phase 2: games and API

- `GameCreate.party` (`schemas.py`, `setup.py`); refused for tournaments.
- Views: `party` in `GameView` (slots, revealed modifiers, the next threshold, each team's charges,
  the active stage); new step events `modificador` (a reveal) and `poder` (a use), private details
  per seat.
- No database migration: the run is part of the pickled `GameSession`. Games pickled before party
  mode load with `party = None` (a property with a default, like `Match.players`).
- `make gen-api`, `docs/api.md`, examples in `app/games/examples.py`.
- Offline games get it for free: `local.py` runs the same session code in Pyodide.

### Phase 3: UI (`frontend/`)

- Play setup: a "Modo fiesta" card or row (intensidad, grant mode), stored in the profile like the
  scoring.
- Table: five slots next to the Scoreboard; a reveal animation at the deal (card flip, name, one
  line); active stage and permanents as chips; charges as a "Poderes" menu in the ActionBar (desktop
  hover/open layouts) and the mobile sheet; targeting (pick your card, then a rival); swap, redraw and
  trucha reveal animations; key bindings in `keys.ts`; the MoveLog lists powers.
- A how-to page for the mode (es/en) outside the reglamento pages, since none of this is reglamento.
- End screen fun facts: the run's deck and the power that swung the most points.

### Phase 4: second batch

Flor, Cuatro cartas, Rebobinar and Escudo (the reaction phase) if they were cut from v1; tuning
from the Phase 0 numbers.

### Phase 5: client-side bots

**Done another way** (ADR 0010): they play party games with the server's bot behind them, without
porting the party rules to `frontend/src/lib/bots/sim/`.

v1 cut (decided): **strict mode, server bots only**, all formats, modifiers 1-9, 11, 13-24, 27, 28
and 30. The second batch adds the reaction phase (Rebobinar, Escudo, Carta falsa and its
challenges), Flor with mega flor, and Cuatro cartas; interactive mode comes after.

## 8. Edge cases

- **Two thresholds in one mano**: the first reveals at the next deal, the second when it ends.
- **Threshold crossed by the final mano**: no reveal.
- **A reclamo moves the last mano's points**: reveals happen at the deal, after reclamos close, so
  nothing to undo.
- **Charge with nothing to act on** (rival with no unplayed cards, no undealt card of that number):
  not offered.
- **Unused charges** are lost when their manos are over.
- **A threshold crossed while a modifier is in play**: the next one waits for it to end.
- **Games saved before modifiers lasted a number of manos**: what they held stacked ends at their
  next deal (`PartyRun.in_play` is None), and the run goes on by the new rule.
- **Al revés with a team at target − 1**: fine, nobody reaches the target through it (the trailing
  team ends at most at the leader's old score).
- **Carta falsa challenged after a Robo moved it**: the challenge names a card in the current
  holder's hand or on the table; the sanction falls on the team that set the fake face.
- **Robo of a trucha card**: the fake face travels with it.
- **Two jokers on the same number**: drawn from undealt cards, so no duplicates; if none remains, the
  charge is not offered for that number.
- **Barajar de nuevo after envido was querido**: the envido stands (snapshot); it is only legal before
  the target has played a card.
- **Jerarquía al revés and pardas**: ties are still equal ranks, so pardas (7) work unchanged.
- **Muerte súbita and truco**: the ladder is unchanged; a single parda goes to the mano.
- **The host leaves**: nothing waits on a timer (the API stays stateless): a pending reaction is
  just a turn like any other. A player who doesn't come back ends the game (ADR 0007).
- **Pica-pica manos (reglamento format)**: powers only reach the rival of the current duelo; team
  charges can be used by whichever teammate is in a duelo.

## 9. Decisions and remaining questions

Decided by the project owner (2026-12-15):

1. **Trigger**: every 10 points of the combined score (§1.1).
2. **Grants**: a random draw biased by the score gap towards the trailing team (§1.4, §2.3).
3. **Al revés**: a swap, capped at 5 points per score (§4.3).
4. **Rebobinar**: undoes the last ronda (§3.2).
5. **Fake cards**: two modifiers. Carta trucha is the debuff (its holder doesn't know), Carta falsa
   the buff (its holder chooses the face, rivals may challenge it; débil and fuerte variants, §4.6).
6. **The deck stays hidden**: five face-down slots, nothing more (§1.2).
7. **v1**: strict mode and server bots only (§7).
8. **Flor**: yes, simplified, with the mega flor jackpot when a whole team has flor in the same mano
   (§4.4).

Decided by the project owner (2026-12-23), after playing it:

9. **A limited number of manos, no stacking** (§1.3): powers piled up until the partido ended, a
   rule stayed until another replaced it and Carta trucha stayed for good. Now each lasts three
   manos (one for the instants and Doble o nada) and the next one waits for its turn.
   Consequence: **Escudo is out of the draw** (`Modifier.drawn`), since there is never a rival
   power beside it to stop. Its code stays for the games saved with one.
10. **The table says what is in play, who has it and for how long**, and why behind a small
    question mark (§10, UI).

Still open, with the answer this plan assumes:

- **Carta falsa reaches both teams** (one each), reading "it should affect both" as both teams. If
  it meant one team by the sorteo, it becomes a normal S grant.
- **Sanctions**: 1 point (débil) and 2 (fuerte), paid by the challenger when wrong and by the faker
  when caught.
- **Bias curve**: `0.5 + 0.02 · min(gap, 20)`, so 90% at most. Phase 0 can tune it.

## 10. What is built

- **Engine** (`backend/app/truco/party/`): the run (draft by intensity, reveals every `target / 3`
  combined points at the deal, one modifier in play at a time for its manos, the biased sorteo
  with the edge ledger, charges, the stage) and all 31 modifiers of §3: Robo, Cambio, Comodín
  blanco, Comodín negro, Barajar de
  nuevo, Espía, Mudo, Ancho asegurado, Carta oculta, Carta falsa and Carta falsa fuerte; Seguro de
  truco, Tanto mágico, Truco cargado, Señas claras, Rebobinar, Pase entre socios and Escudo; Carta
  trucha, Al revés, Robin Hood, Doble o nada, Envido picante, Truco caro, Jerarquía al revés,
  Muerte súbita, Boca arriba, Silencio, Flor (with mega flor), Cuatro cartas and Pasala.
- **Reactions**: a power that needs another player's choice queues a `Reaction` (seat, power,
  options) on the mano. While one is pending, that seat is the one to act and its only moves are
  the reaction's (`usar_poder` with `power` set, or `pasar`). Escudo is offered when a rival power
  targets its team, Rebobinar after the team loses a ronda that doesn't decide the mano, Pase
  entre socios asks the partner for a card, Pasala asks every seat for one at the deal.
- **Carta falsa**: the owner picks the card and any face not in their hand or on the table. Both
  teams get one (Ambos). The table knows how many fakes each team holds (`PartyView.falsas`), not
  which card. While it is in play, every player has a `desafiar` right, once a mano per
  team, at a rival who has played or once the envido is querido. Caught: the cards are exposed,
  the envido and the rondas judged again on the real cards, and the challenger's team scores the
  sanction (1 débil, 2 fuerte). Missed: the challenged team scores it.
- **Flor**: scored at the deal (3, or 6 for a mega flor: every player of the team has one; best
  flor wins, the closest to mano on a tie) and the envido is off for that mano.
- **Pluggable**: each modifier is one class (`party/base.py`: metadata plus hooks with neutral
  defaults: `on_reveal`, `on_deal`, `on_contest`, `after_ronda`, `rank`, `tanto`,
  `envido_points`, `truco_points`, `hand_winner`, `allows`, `sena_chance`, `uses`/`use` for
  charges, `offer`/`react` for reactions and `rights`/`exercise` for rights like `desafiar`),
  registered with `@register`. The draft, reveals, grants, legal moves, the API's catalogue and
  views pick it up. Bots use a power only with a rule in `app/bots/party.py`.
- **API**: `party` in `POST /api/games`, `GET /api/games/party/modifiers`, `GameView.party`, the
  `usar_poder` action, the `modificador`, `usar_poder`, `flor_fiesta`, `desafio`, `carta_trucha` and
  `carta_oculta` events, and `CardModel.effect` / `shown_as` (`docs/api.md`). Offline games run the
  same code in Pyodide.
- **UI** (`frontend/src/lib/party/`, `components/party/`): a Modo Fiesta button on the setup screens (the room and Partida local)
  (Apagado by default; the mode, Estricto or Interactivo, is under Personalizar). At the table, a panel under the score
  (a one-line strip on a phone, whose text opens with a tap) shows the modifier in play: its name,
  what it does, who has it (a team, one each, or the whole table), a dot for each mano with the
  ones left lit, and for a power its button when it can be used now, else what is going on with it
  (on your turn, not used yet, used by whom and at whom: `lib/party/inPlay.ts`). A small question
  mark says why: when it came up and, by sorteo, the score then and the chance that team had
  (`RevealView.score`, `odds`). Under it, the ones already over, the slots still face down and
  when the next turns up. Espía's and Boca arriba's cards and the flor are there too. A marker reads
  three ways: its **shape** is the audience (circle: a player, shield: a team, hexagon: the
  table), its **icon** the meaning, its **colour** the power (1 slate, 2 emerald, 3 sky, 4 violet,
  5 gold). Using a power asks only what it still needs (target, card, number, suit). A reaction
  opens a dialog for the seat that answers. A reveal shows the modifier big over the table for a
  moment. Cards a power touched smoke in the power's colour (red once caught as a fake); the
  owner sees which card, a carta falsa wears its face in the corner, and a carta oculta lies face
  down for everyone else.
- **Both modes**: Franco asked for Modo Fiesta in interactive mode too. Powers are used the same
  way (on your own turn to play a card, once a ronda); with Tanto mágico, the raised tanto can be
  declared and a reclamo checks it against the cards plus 3 (11.7); a carta falsa's face is not
  provable by a reclamo (shown, the card is the real one), so a reclamo can catch it as a
  challenge does.
- Small choices made while building: a power is limited to one per player per ronda (a turn
  without a card played isn't a clear unit); Mudo stops the target _starting_ an envido but lets
  them raise one they answer; Ancho asegurado goes by the sorteo like other player modifiers;
  Pasala isn't drawn in the reglamento format (its pica-pica manos have no one on the right).
- **Next**: the Phase 0 power measurements.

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
