# Chinchón: rules of the game

The rules the app plays by, numbered so that the engine (`backend/app/chinchon/`) and its tests can cite them as `(C5.2)`. They start from the rulebook of the Juegos Bonaerenses ([Chin-Chón, older adults](https://juegos.gba.gob.ar/wp-content/uploads/2026/reglamentos/especificos/deportes_adultos_mayores/chin_chon.pdf), cited as "Art. N") and fill in what that rulebook leaves out with common practice. Each rule says where it comes from. What you can choose when you create the match is marked as an **option**.

The official rulebook is for tables of four with judges. The app is the judge: it allows no illegal move and arranges the melds by itself when someone cuts, so the fouls and their penalties (Art. 9) don't apply.

## C1. Deck and values

1. By default the game uses 50 cards: the 48-card Spanish deck (1 to 12 in the four suits) and two jokers (Art. 5.1). **Option:** 48 cards without jokers, or 40 without the 8s, 9s and jokers (common practice).
2. For runs, cards follow their number: 1, 2, 3... 12. In the 40-card deck the 10 follows the 7 (common practice). The ace is only low, before the 2: no run goes on from the king to the ace (Art. 7.4).
3. At the end of each hand, every loose card adds its number (common practice); a loose joker adds 20 (Art. 5.5).

## C2. Players

1. 2 to 4 players, each on their own (the rulebook asks for tables of four, Art. 6.1; fewer players is common practice). The player who ends with the fewest points wins (Art. 3).

## C3. The deal

1. The dealer gives seven cards to each player, one at a time, starting with the player on their right. The next card is turned up: it starts the pile. The rest stay face down: the stock (Arts. 7.1 and 7.2).
2. The first dealer is drawn by lot (Art. 6.4). Each new hand is dealt by the next player still in the game (common practice).
3. In the app, "the right" is the next seat: the seat after the dealer starts, and play moves from seat to seat among the players still in the game.

## C4. A turn

1. On their turn, each player takes one card: the top of the stock or the top of the pile (Art. 7.6).
2. Then they throw a card to the pile, to hold seven again (Art. 7.6), or they cut (C6).
3. You can't throw the card you just took from the pile (common practice).
4. Jokers are never thrown (Art. 5.4).

## C5. Melds

1. A meld is a run or a group of three cards or more (Art. 7.3).
2. Run: consecutive cards of the same suit (C1.2).
3. Group: cards of the same number; three or four (Art. 7.5).
4. A joker stands for any card, but each meld holds one joker at most (Art. 5.3), and it is never added to someone else's meld (Art. 5.4).

## C6. Cutting

1. Instead of throwing, a player may cut if, setting one card aside, their loose cards add up to 5 or less (Art. 7.7).
2. They cut by putting that card face down and laying down their melds (Art. 7.8). The app arranges them the way that leaves the fewest points.
3. Then each of the others, in order from the player after the cutter, lays down their melds and may add cards to any meld already on the table (Arts. 7.9 and 7.10). The app does it for everyone, the way that leaves each of them the fewest points.
4. A joker already laid down is never swapped for another card (the app doesn't allow it).

## C7. The points of each hand

1. Each player adds up what they have loose (Art. 8.2).
2. Whoever cuts with no loose cards (all seven cards in melds) scores **minus ten**: minus 10 (Art. 8.4). **Option:** without minus ten, it scores 0.
3. **Chinchón:** whoever cuts with all seven cards in a single run, with no joker, wins the match on the spot (Art. 8.8). With a joker, it counts as minus ten (Art. 8.8).
4. If the stock runs out, the pile, minus its top card, is shuffled and becomes the stock (Art. 7.12). If it runs out again, the hand ends without a cut: each player lays down their melds, in order from the player who had to draw, and adds up their loose cards (Art. 7.12).

## C8. Going out and the rejoin

1. A player who passes 100 points is out (Arts. 7.13 and 8.1, which play to 101). **Option:** 101.
2. **Option, rejoin** (common practice; the rulebook doesn't allow it, Art. 7.13): a player who goes out comes back once, with the score of the highest player still in. There is a rejoin only while at least two players are still in.

## C9. End of the match

1. The match ends when only one player is still in the game: they win (Art. 3).
2. If everyone goes out in the same hand, the player with the fewest points wins; if tied, the one who cut (Arts. 8.5 and 8.6).
3. A chinchón ends it at once (C7.3).
