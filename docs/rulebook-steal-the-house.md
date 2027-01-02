# Steal the house: rules of the game

The rules the app plays by, numbered so that the engine (`backend/app/house/`) and its tests can cite them as `(R4.2)`. Steal the house ("casita robada" in Spanish) is a family game with no official rulebook: these rules are the common way to play it in Argentina, from three sources, and they fill in what none of them says:

- **Córdoba:** the leaflet [La casita robada](https://hacemosescuela.cba.gov.ar/wp-content/uploads/2023/07/primaria-matematica-lacasitarobada.pdf), by Córdoba's Ministry of Education.
- **Naipes:** the blog [Reglamento de juegos de naipes](http://reglamentodejuegosdenaipes.blogspot.com/).
- **Pagat:** [Stealing Bundles](https://www.pagat.com/fishing/bundle.html), which describes this game as its Argentine version.

Each rule says where it comes from. What you can choose when you create the match is marked as an **option**.

## R1. The deck

1. It is played with the 40-card Spanish deck: 1 to 7, jack, knight and king of each suit (Naipes and Pagat: 40 or 48 cards).
2. Only the number matters: two cards match if they have the same one, whatever their suits (Pagat).

## R2. Players

1. 2 to 4 play, each for themselves (Naipes, Pagat).

## R3. The deal

1. The dealer gives each player three cards and puts four face up on the table (Córdoba, Naipes).
2. Once everyone has played their three cards, the same dealer gives three more to each, with no new cards for the table, until the stock runs out (Naipes, Pagat). With two players there are six deals in a hand; with three, four; with four, three.
3. The first dealer is drawn, and the next player deals each new hand (common practice).
4. Play goes to the right (Pagat). In the app, "the right" is the next seat. Whoever sits after the dealer starts.

## R4. A turn

On their turn, each player plays **one** card from their hand and does **one** of these things with it:

1. **Take.** If the table has cards of its number, they take all of them, along with the one they played (Pagat).
2. **Steal.** If the top card of another player's house has its number, they take the whole house (Córdoba, Naipes, Pagat).
3. **Add.** If the top card of their own house has its number, they put it on top (common practice: some tables play it and others don't).
4. **Leave.** It stays face up on the table. A card is only left when none of the cards in hand can take, steal or add (Naipes: whoever can't take anything leaves a card).
5. If the card is good for more than one thing, the player chooses one: somebody else's house counts "as one more card on the table" (Naipes).

## R5. The house

1. The cards each player takes pile up face up beside them: that is their house (Córdoba).
2. The card that was played stays on top (Pagat). It is the only one in sight, and the one the others have to match to steal it.
3. What is stolen goes under the card played and on top of the house the player already had (Pagat). Whoever was robbed is left with none, and starts another with the next cards they take.

## R6. The end of the hand

1. The hand ends when the stock has run out and everyone has played their cards.
2. The cards left on the table go to the last player who took or stole (Córdoba, Pagat). If nobody did, they are nobody's.
3. Whoever has the most cards in their house wins the hand (Córdoba, Naipes, Pagat).
4. If there is a tie for the most, the hand is nobody's and another one is played (no source settles it: it is the app's own rule).

## R7. The end of the match

1. **Option:** how many hands it takes to win. The match goes to the first to win one hand (the usual), two or three.
