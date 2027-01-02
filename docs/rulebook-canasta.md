# Canasta: rules of the game

The rules the app plays by, numbered so that the engine (`backend/app/canasta/`) and its tests can cite them as `(T5.2)`. There is no official Argentine rulebook: canasta isn't among the games of the Juegos Bonaerenses. The game was born in Montevideo in 1939, and these are classic canasta's rules as [Pagat](https://www.pagat.com/rummy/canasta.html) describes them ("Pagat"). What Pagat leaves out comes from [Bicycle](https://bicyclecards.com/rules/canasta) ("Bicycle") and from two Argentine rule sheets: the [Olimpiadas Viales](https://olimpiadasviales2013.webnode.com.ar/disciplinas/canasta/)' ("Viales") and [El Dragón Azul](https://eldragonazul.com.ar/juegos/mazo-de-prototipado/juegos/canasta/)'s ("Dragón"). Each rule says where it comes from. What you can choose when you create the match is marked as an **option**.

The app is the judge: it refuses illegal moves, puts the red threes down by itself and does the sums.

## T1. Cards and their values

1. It is played with 108 cards: two English decks of 52 and four jokers (Pagat).
2. The jokers (wild cards) are the four jokers and the eight twos (Pagat). The others are natural cards.
3. Each card is worth: joker, 50; two and ace, 20; 8 to king, 10; 4 to 7 and the black three, 5 (Pagat).
4. The red threes aren't played: they are prizes (T4). The black threes only cover the pile (T7.4) or go down when cutting (T8.5).

## T2. Players

1. **Option:** in pairs, two against two with partners facing each other (Pagat), heads up (Pagat), or three players, each for themselves (Dragón). Below, a "side" is a pair, or each player when they play alone.
2. In the app, the turn always passes to the next seat. The player after the dealer starts, and the deal moves on one seat every hand (Pagat).

## T3. The deal

1. Each player gets 11 cards in pairs, 15 heads up (Pagat) and 13 with three players (Dragón).
2. The rest stay face down: the stock. Its top card is turned over: that is the pile (Pagat).
3. If that card is a joker or a red three, another one is turned over on it, until one that isn't comes up. The pile then starts frozen (T7.3) (Pagat).

## T4. Red threes

1. Whoever gets a red three puts it on the table and takes another card from the stock. The app does it for everyone (Pagat).
2. Each red three is worth 100 points. If a side has all four, they are worth 800 (Pagat).
3. If the side laid no meld down in the hand, those points are taken away (Pagat).
4. The red three left in the pile at the start goes to whoever takes the pile, who draws no other card for it (Pagat).

## T5. The turn

1. First you take cards: one from the stock in pairs, two heads up and with three players (Pagat), or the whole pile (T7). If only one is left in the stock, you take that one.
2. Then you may lay melds down and add cards to your side's (T6).
3. The turn ends by throwing a card on the pile (Pagat).
4. Unless they cut (T8), a player must have at least one card left after throwing (Pagat). The app doesn't let you lay down cards that would prevent it.

## T6. Melds and canastas

1. A meld is three or more cards of the same number, from 4 to the ace (Pagat). There are no runs.
2. It has at least two natural cards and at most three jokers (Pagat).
3. Each side has only one meld of each number. What either partner lays down belongs to the side (Pagat).
4. A meld of seven cards or more is a **canasta**: clean if it has no jokers, mixed if it does (Pagat). Cards can still be added to it. A clean one that gets a joker becomes mixed (Pagat).
5. **Opening:** the first meld a side lays down in the hand needs a minimum of points, by its score when the hand started. Below 0, 15; from 0 to 1495, 50; from 1500 to 2995, 90; from 3000, 120 (Pagat; Viales for the 15).
6. Several melds can go down together to reach the minimum. The cards' points count (T1.3), not the prizes (Pagat).

## T7. Taking the pile

1. It is taken whole, and its top card is used right away (Pagat).
2. If the pile isn't frozen, that card can go down with two natural cards of the same number from the hand, with one natural card and a joker, or be added to a meld of the side (Pagat).
3. The pile is frozen if it holds a joker or a red three (Pagat). It is also frozen for a side that hasn't opened yet (Pagat). When frozen, it is only taken with two natural cards from the hand of the same number as its top card.
4. It can't be taken when its top card is a joker or a black three (Pagat).
5. Whoever opens by taking the pile has to reach the minimum with cards from their hand and the top card. The rest of the pile doesn't count (Pagat).
6. A player with a single card can't take a pile of a single card (Bicycle).

## T8. Cutting

1. A player cuts by running out of cards: they lay them all down, or all but one, which they throw (Pagat).
2. Their side must have a canasta, counting the ones laid down in that turn (Pagat). Heads up, two (Pagat).
3. In pairs, before cutting you may ask your partner "may I cut?", once per turn, after taking cards and before laying any down. The answer is binding: with a yes you have to cut in that turn, and with a no you can't (Pagat). The app only lets you ask when you can cut.
4. **Concealed hand:** a player cuts with a hidden hand by laying their whole hand down in one turn, with a full canasta of their own, having laid nothing down before in the hand and without adding cards to their partner's melds (Pagat).
5. Only when cutting can three or four black threes go down, without jokers (Pagat).

## T9. The stock runs out

1. With no cards in the stock, play goes on as long as each player takes the pile. When the player to move can't or won't, the hand ends without a cut (Bicycle).
2. If the last card of the stock is a red three, whoever drew it puts it on the table and the hand ends there (Bicycle).

## T10. The hand's points

1. Each side adds up the value of the cards it laid down and takes away that of the cards left in hand, also those of the player who cut or their partner (Pagat).
2. It adds 500 for each clean canasta and 300 for each mixed one (Pagat).
3. Cutting adds 100, and 100 more with a concealed hand (Pagat).
4. Red threes add or take away as in T4.

## T11. The match

1. It is played to 5000 points (Pagat). **Option:** to 3000 or 1500, for shorter matches (the app's).
2. It ends with the hand in which a side gets there. Whoever has the most points wins (Pagat). If the top is tied, another hand is played (the app's).
