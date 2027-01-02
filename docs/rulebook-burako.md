# Burako: rules of the game

The rules the app plays by, numbered so that the engine (`backend/app/burako/`) and its tests can cite them as `(U5.2)`. They start from the rulebook of the Juegos Bonaerenses ([Burako, older adults, 2026](https://juegos.gba.gob.ar/wp-content/uploads/2026/reglamentos/especificos/deportes_adultos_mayores/burako.pdf), cited as "Art. N"), which is for two players. The game in pairs, and what that rulebook leaves out, come from [Pagat](https://pagat.com/rummy/burako.html) ("Pagat") and from the sheet inside [Ruibal](https://ruibalgames.com/wp-content/uploads/2015/10/Reglas-de-juego-Burako.pdf)'s box ("Ruibal"). Each rule says where it comes from. What you can choose when you create the match is marked as an **option**.

The app is the judge: it refuses illegal moves, hands out the pots and does the sums.

## U1. Tiles and their values

1. It is played with 106 tiles: 1 to 13 in four colours (black, blue, red and yellow), two of each, and two jokers (Pagat).
2. The jokers (wild tiles) are the two with a figure and the eight twos (Art. 10.1).
3. Each tile is worth: joker, 50; two, 20; one, 15; 8 to 13, 10; 3 to 7, 5 (Pagat).

## U2. Players

1. **Option:** in pairs, two against two with partners facing each other (Pagat), or heads up (Art. 1). Below, a "side" is a pair, or each player when they play alone.
2. The turn always passes to the next seat. A player picked at random starts the first hand, and the next player along starts each one after it (Pagat).

## U3. The deal

1. Each player gets 11 tiles in pairs (Pagat) and 12 heads up (the Bonaerenses' rulebook). Some tables deal 15 heads up (Pagat, Ruibal).
2. Two **pots** of 11 tiles are put aside, one for each side (Pagat).
3. The rest stay face down: the stock, of 40 tiles in pairs and 60 heads up. The pile starts empty (Pagat).

## U4. The turn

1. First you draw: one tile from the stock, or the whole pile (Art. 11.5). You don't have to use any tile of the pile to take it, and it needs no minimum size (Art. 11.12).
2. The player who starts the hand may throw the first tile they drew on the pile and draw another (Art. 11.4). Only on their first turn, before laying anything down.
3. Then you may lay down melds and add tiles to your side's (U5). There is no minimum of points to lay down (no source asks for one).
4. The turn ends by throwing a tile on the pile (Art. 11.8), where it stays in sight.
5. If you take a pile of a single tile you can't throw that same tile on that turn, unless you have no other (the app's own: otherwise two players could pass the same tile back and forth for ever).

## U5. Melds

1. A **run** is three or more tiles in a row of the same colour. The 1 goes before the 2 or after the 13, never in the middle (Art. 6.1).
2. A **group** is three or more tiles of the same number, of any colour, repeated or not (Art. 6.2, Pagat). It may be of twos: there the twos count as twos.
3. Each meld takes **one joker** at most (Pagat). The Bonaerenses' rulebook allows two when there are twice as many tiles (Art. 6.5); the app follows the more common way.
4. A two in its own place, in a run of its colour, isn't a joker. That meld may also take a joker (Pagat).
5. A run's joker moves when the tile it stands for arrives, but it never leaves the meld (Art. 10.2 and 10.3). The app places it by itself: it fills the gap if there is one, and otherwise goes to an end. A two that was a joker and ends up in its own place stops being one (Art. 10.2).
6. What either partner lays down belongs to the side (Pagat). A side may have several melds of the same number or colour, and they never join (the app's own).

## U6. Canastas

1. A meld of seven tiles or more is a **canasta** (Pagat).
2. It is **clean** without jokers and **mixed** with one (Art. 6.3). A two in its own place doesn't spoil it (Art. 10.2).
3. It can keep growing. A clean one that gets a joker becomes mixed, and a mixed one whose joker was a two that ends up in its own place becomes clean (follows from U5.5).

## U7. The pot

1. The first player of each side to run out of tiles takes a pot: 11 new tiles (Pagat).
2. **Directly:** they lay all their tiles down, take the pot and go on in the same turn (Art. 8.3).
3. **Indirectly:** they run out by throwing the last one. They take the pot and play it from their next turn (Art. 8.4).

## U8. Closing

1. The hand is closed by running out of tiles when your side has already taken the pot and has at least one canasta (Art. 12.2 and 12.3), counting those laid down on that turn.
2. You may close by laying down every tile or by throwing the last one, and that last one may be a joker (Art. 11.12). Pagat points out that sources disagree on whether you must throw a tile to close; in the app you don't have to.
3. If you can't close yet and the pot is already taken, you can't run out of tiles: keep at least two, one to throw and one to go on with. The app won't let you lay down tiles that would break this.

## U9. The stock runs out

1. Whoever draws the last tile of the stock finishes their turn, and the hand ends there without a close (Pagat leaves open whether the next player could take the pile; in the app they can't).
2. If no side has a canasta, the hand is void: nobody scores and it is played again, with the same player starting (Art. 13.1).
3. If any side has one, it is counted as usual, without the points for closing (Art. 14.1).

## U10. The hand's points

1. Each side adds up the tiles it laid down and takes away the ones left in its players' racks (Pagat), the pot's included if it had been taken.
2. Each clean canasta adds 200 and each mixed one 100 (Art. 7.1 and 7.2).
3. Closing adds 100 (Pagat).
4. A side that never took the pot loses 100 (Art. 9.1).

## U11. The match

1. It is played to 3000 points (Pagat, Ruibal). **Option:** to 2000 or to 1500, which is what the Juegos Bonaerenses play to.
2. It ends with the hand in which a side gets there. The one with the most points wins (Pagat). On a tie at the top, another hand is played (the app's own).
