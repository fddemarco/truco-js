# Truco: rules of the game

The rules the app plays by, numbered so that the engine (`backend/app/truco/`) and its tests can cite them as `(11.6)`. It is Argentine truco without flor, to 30 points, one against one, two against two or three against three.

- **It is written for the app:** it says only what the engine does. What people look after at a real table (shuffling well, cutting, not turning a card over while dealing) the program does here, and it has no rule.
- **The numbers skip** because they are the ones the code already cites. A missing one is about something the app doesn't play. Don't shift them: a new rule takes a free number of its chapter.
- **Where the rules come from:** they are the usual ones, with what changes from table to table settled as in tournaments of six: no flor, pica-pica from 5 to 25, and a falta envido that is worth the match in the lower half. The starting point was the 2026 rulebook of the Se Pica TSA tournament. This text is ours, and they have nothing to do with the app.
- **Other ways to play it** (flor, another falta envido, to 40): [truco-variants.md](truco-variants.md). Who can do what at each moment: [state-machine.md](state-machine.md).

**The two modes.** In the **strict** one, each player does something only when it is their turn, and the app counts the tallies from the cards in hand. In the **interactive** one you play as at a table: calls are made out of turn, tallies are lied about, claims are made and mistakes forgiven, and the app is the referee. A rule that belongs to only one mode says so.

## 1. The match

- **1.2 The table.** Two teams, with their players alternating: there is always a rival on your right and on your left. The full table is three against three. The app also sets up two against two and one against one, with the same rules.
- **1.3 Who wins.** The first team to reach 30. There are no sets and no return match: it is a single match.
- **1.4 The two halves.** Up to 15 points, included, a team is in the lower half ("malas" in Spanish). From 16 on, in the upper half ("buenas").
- **1.5 There is nothing beyond 30.** Whatever goes past it is lost.
- **1.6 No flor.** Three cards of the same suit are a good envido and nothing else: the best two count.

## 2. The words

- **Round:** one card from each player. **Hand:** what is played with one deal, up to three rounds.
- **The opener:** the player on the dealer's right. They open the first round and win the ties. **The last:** the last one to play.
- **Tie:** a round drawn between rivals.
- **Redonda** is the Spanish word for the hand that everybody plays together; here it is a **full-table hand**. **Pica-pica:** the hand that is played in duels of one against one.
- **Active:** a player who is still in the hand. They stop being active when they fold or cover.

## 3. The seats

- **3.4 The number.** Each player has a number in their team: 1, 2 or 3 (1 or 2, with four players). It is the same for the whole match.
- **3.5 Face to face.** With six players, the rival with your number sits three seats further on. With four, it is the one across from you.

## 5. The deck and the deal

- **5.1 The cards.** The 40 Spanish ones: no eights, no nines and no jokers.
- **5.2 The first dealer.** It is drawn: each player takes a card, and the one with the highest in truco deals. Those who tie draw again.
- **5.5 Three each.** One at a time, from the player on the dealer's right. That one is the opener.
- **5.7 Going round.** After each hand, the next player to the right deals.

## 7. The rounds

- **7.1 The order.** The opener starts, and play goes on to the right.
- **7.2 The highest wins,** by Annex A, and whoever played it opens the next round.
- **7.3 Two equal cards of the same team** are not a tie: the round is theirs, and the one who played it first opens.
- **7.4 If the one who opens is gone,** the first active player to their right opens.
- **7.5 What is won stays won.** A round doesn't change hands because someone leaves later.
- **7.6 Who wins the hand.** Whoever wins two rounds. With ties:
  - If the first is tied, the second decides; if that is tied too, the third.
  - If the second or the third is tied, whoever won the first wins.
  - If all three are tied, the opener's team wins.
  - After a tie, the opener starts.

## 8. Leaving the hand

- **8.1 Covering** (interactive). The player turns their cards face down and plays no more in that hand: they make no calls, no answers and no signals. The cards stay on the table, so they can still prove the envido.
- **8.3 Folding.** The same, but the cards are mixed with the others: nothing can be proven with them any more.
- **8.4 The team folds.** With partners, and in a full-table hand, one player takes the whole team out.
- **8.5 If a call was waiting.** One player folding alone doesn't answer for the team: those who are left may accept. If the last one folds, or all of them together, it is a «no quiero».

## 9. Showing

- **9.7 Showing the cards** (interactive). An active player can show theirs whenever they want, to the whole table at once.

## 10. What is said

- **10.1 Who answers.** In the strict mode, the first rival to the right of whoever called. In the interactive one, anyone of that team, and the first thing said stands.
- **10.3 Asking for pardon** (interactive). The team that called by mistake asks for it not to count. If a rival agrees before the next play, everything goes back to how it was. If not, the call stands.
- **10.4 Quiero and no quiero.** A call is answered with one of the two, or by raising it.

## 11. The envido

- **11.1 The tally.** From 1 to 7, each card is worth its number. Figures are worth 0. Two of the same suit add 20 to what they are worth. Without two of a suit, the highest card counts. So a tally goes from 0 to 7 or from 20 to 33.
- **11.2 When.** In the first round, and while no truco has been accepted.
- **11.3 The calls** are envido, real envido and falta envido. They can be raised as Annex B says, and the falta is worth what 11.9 says.
- **11.4 Saying the tallies.** Once it is accepted, the opener speaks first and it goes on to the right. The first number said stands.
  - **Strict:** the app says them, and they are always true. A player keeps quiet while their team is winning.
  - **Interactive:** each player says the one they want, even if they don't have it.
- **11.5 «Son buenas»** is admitting that the rival has more, without saying how much you had.
- **11.6 With equal tallies,** whoever is closest to the opener wins.
- **11.7 Claiming** (interactive). Whoever doubts the winning number can ask for it to be proven, until the next hand is dealt. The number has to come out exactly from the cards of whoever said it. If it doesn't, or if those cards are in the deck, all the points of the hand go to the one who claimed, those already scored and those still to come. Each team claims once.
- **11.8 Claiming against the loser** (interactive). Lying about a tally and losing is paid for too, but only if the cards were left in sight: the player played them all, or showed them.
- **11.9 The falta envido.** With both teams in the lower half, whoever wins it wins the match. If either is in the upper half, it is worth what the leader still needs.
- **11.10 If the envido reaches 30,** it is over: the truco that was waiting doesn't count.
- **11.11 The envido comes first.** Whoever is called truco in the first round can answer with an envido. That one is played, and then the truco is answered.

## 12. The truco

- **12.1 The ladder.** Truco, retruco, vale cuatro. The team that accepted the last one raises, never the one that called it. Answering by raising is accepting what came before.
- **12.2 What the hand is worth:**

| The last call | Accepted | Not accepted |
| --- | --- | --- |
| Nothing | 1 | |
| Truco | 2 | 1 |
| Retruco | 3 | 2 |
| Vale cuatro | 4 | 3 |

- **12.3 Calling wrongly** (interactive). A player can call skipping a step, or when it isn't theirs to raise. If the rival answers, it counts like any other.
- **12.4 Objecting** (interactive). Instead of answering, the rival can object, and that call is wiped out.
- **12.5 Forgiving it** (interactive). What 10.3 says holds here too.

## 13. Calling in turn and out of turn

In the strict mode only the player whose turn it is calls. The rest of the chapter is about the interactive one.

- **13.1 It is the turn of** whoever plays the next card.
- **13.2 In turn,** the call stops the hand: nobody plays until it is answered.
- **13.4 Out of turn** any active player can call, and it stops nothing: the rival answers if they want.
- **13.5 It expires** with the next card that is played, if nobody answered it.
- **13.6 Envido and truco at once:** the envido is answered first.

## 14. Talking and making signals

- **14.2 Lying is allowed.** With the voice, with the signals and, in the interactive mode, with the tally. It is part of the game.
- **14.3 No codes of your own.** Partners don't agree on another way to tell each other their cards.
- **14.4 The signals** are those of Annex C, for the partners, and the players across the table see them: the one beside you can't see your face. A rival across can see them too.
  - **Strict:** they are one more move, up to three a turn, unless the table chooses otherwise. A partner who is a person always sees them; a bot, or a rival, if luck has it.
  - **Interactive:** they are made live, and whoever is looking sees them.

## 15. Pica-pica

- **15.1 When.** In the hand after the one that takes a team to 5. From there a pica-pica hand and a full-table one alternate, until someone reaches 25: after that they are all full-table hands. If 25 is reached in the middle of a pica-pica hand, it is played to the end. If 30 is reached, it isn't.
- **15.2 Against whom.** Against the rival with your number.
- **15.3 With the same cards.** They are dealt only once, for all the duels.
- **15.4 In what order.** The opener starts. When their duel ends, the first one to the right who hasn't played goes on. In each duel, whoever starts it is its opener.
- **15.5 While waiting,** nobody calls. In the interactive mode, whoever doesn't want to play theirs can leave their cards in the deck, and loses it. If both do, that duel is worth nothing.
- **15.6 Staying out of it** (interactive). A signal from someone who isn't in the duel gives the rival all the points of that duel, and their team a warning (19.2). If both teams meddle, the duel ends 0 to 0.
- **15.7 Folding in a duel** is not accepting what was called: there is nobody else to answer.
- **15.8 The falta envido** in a duel is worth 6, always.
- **15.9 Until when you can claim.** Until someone does something in the next duel. In the last one, until the cards are dealt.
- **15.10 A duel is settled between its two players:** the pardons and the objections are theirs.

One against one, the whole match is one duel after another. Each hand is counted as a full-table one, so the falta envido is that of 11.9.

## 16. The points

- **16.2 Everything adds up.** The envido and the truco are scored separately, and in pica-pica those of each duel, for whoever won them.
- **16.8 A claim or a warning** can change a match that seemed to be over.

## 19. The warnings

- **19.2 The second one loses.** They belong to the team, not to the player. With two in the same match, the rival wins, whatever the score.

## Annex A. What each card is worth in truco

From the highest to the lowest. Those on the same line tie.

1. The ancho of swords (1)
2. The ancho of clubs (1)
3. The 7 of swords
4. The 7 of coins
5. The 3s
6. The 2s
7. The false anchos (1 of cups and 1 of coins)
8. The kings (12)
9. The knights (11)
10. The jacks (10)
11. The false 7s (7 of cups and 7 of clubs)
12. The 6s
13. The 5s
14. The 4s

## Annex B. What the envido is worth

### B.2 The calls and their points

They only chain like this. The sum is always the same: **accepted, the calls add up** (envido 2, real envido 3); **not accepted, everything but the last one adds up,** or 1 if there was only one.

| What was called | Accepted | Not accepted |
| --- | --- | --- |
| Envido | 2 | 1 |
| Envido, envido | 4 | 2 |
| Envido, real envido | 5 | 2 |
| Envido, envido, real envido | 7 | 4 |
| Real envido | 3 | 1 |
| Falta envido | the falta | 1 |
| Envido, falta envido | the falta | 2 |
| Real envido, falta envido | the falta | 3 |
| Envido, envido, falta envido | the falta | 4 |
| Envido, real envido, falta envido | the falta | 5 |
| Envido, envido, real envido, falta envido | the falta | 7 |

### B.3 The falta

It is worth what 11.9 says, and 6 in a pica-pica duel. What was called before isn't added to it.

## Annex C. The signals

- **C.1 How they are made.** They can be true or false. Right and left are those of whoever makes the signal. The face is never covered.
- **C.2 What they are:**

| No. | What it says | The gesture |
| --- | --- | --- |
| 01 | The ancho of swords | Raise your eyebrows |
| 02 | The ancho of clubs | Wink your right eye |
| 03 | The 7 of swords | Pull your mouth to the right |
| 04 | The 7 of coins | Pull your mouth to the left |
| 05 | A 3 | Bite your lower lip |
| 06 | A 2 | Blow a kiss |
| 07 | A false ancho | Open your mouth a little |
| 12 | A good envido | Wrinkle your nose |

- **C.3 Nothing else has a signal:** not the other cards, and not having nothing ("ciego"). That is why there is no 08, 09, 10 or 11. In pica-pica only the two in the duel make signals.
