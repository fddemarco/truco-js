# Conga: rules of the game

The rules the app plays by, numbered so that the engine (`backend/app/conga/`) and its tests can cite them as `(K6.2)`. Conga is chinchón's sibling (that is its name in Argentina and Uruguay) and has no official rulebook: every table plays its own. These come from how four sources tell it, and each rule says which one it is from:

- **CG:** [Reglas de la Conga, Conecta Games](https://conectagamesblog.wordpress.com/2015/12/18/reglas-de-la-conga/); [Diario Popular](https://www.diariopopular.com.ar/suerte/quien-se-trepa-la-conga-n349414) publishes the same.
- **TPMP:** [Datos útiles: la conga, Todo Por La Misma Plata](http://todoporlamismaplata.blogspot.com/2018/01/nueva-seccion-datos-utiles-hoy-la-conga.html).
- **WP:** the Uruguayan conga in [Chinchón, Wikipedia](https://en.wikipedia.org/wiki/Chinch%C3%B3n_(card_game)).
- **CGG:** [Reglas de la Conga y el Chinchón, Cartas.gg](https://cartas.gg/reglas/chinchon).

What none of them says is played as in the app's [chinchón](rulebook-chinchon.md), cited as `(C4.4)`. What you can choose when you create the match is marked as an **option**.

What sets it apart from the app's chinchón: the ace of coins is the joker, the opener starts with eight cards, nobody cuts in the first round, and when someone cuts with every card in melds nobody adds cards to theirs.

## K1. Deck and values

1. It is played with the 40 Spanish cards (no eights or nines), and the **ace of coins is the joker** (CG). **Options** (CG): 48 cards, with eights and nines and the same joker; or 50, with two painted jokers, where the ace of coins is a card like any other.
2. For runs, cards follow their number; with 40 cards, the 10 comes after the 7. The ace only goes at the bottom, before the 2 (C1.2).
3. At the end of each hand, each loose card adds its number: the jack 10, the knight 11 and the king 12 (CG, TPMP). A loose joker adds 25 (CG and CGG; 50 at other tables).

## K2. Players

1. 2 to 4 play, each for themselves (CG, TPMP). The last one still in the game wins.

## K3. The deal

1. The dealer gives each player seven cards, one at a time, starting with the next player, who is the **opener** (TPMP). The first dealer is drawn at random, and each new hand is dealt by the next player still in the game (C3.2).
2. The opener gets an eighth card (TPMP, WP). No card is turned up: they open by throwing the one they need least, and it starts the pile. The rest stay face down: the stock.

## K4. A turn

1. After the opener, each player on their turn takes one card, the top of the stock or the top of the pile (CG, TPMP), and throws one to the pile or cuts (K6).
2. You can't throw the card you just took from the pile (C4.3).
3. A joker is never thrown (C4.4).

## K5. Melds

1. A meld is a **run**, three or more consecutive cards of one suit, or a **group**, three or four of one number (CG, TPMP).
2. A joker stands for any card, but each meld holds one at most (Conecta Games, in its app), and it is never added to someone else's meld (C5.4).
3. The ace of coins is always a joker, in a run of coins too: 1, 2 and 3 of coins is a meld with a joker.

## K6. Cutting

1. Instead of throwing, a player may cut if, putting one card face down, their loose cards add up to 5 or less (CG, TPMP). Nobody has to cut (CG).
2. Nobody cuts in the **first round**: everyone must have thrown a card first (TPMP).
3. You can't cut holding **both jokers** (CG). It can only happen with 50 cards.
4. You can't cut if your loose cards would put you **over the limit** (WP: with 96 points or more, only with what keeps you at 100 or less).
5. The cutter lays down their melds. Then each of the others, in order, lays down theirs and may add cards to any meld already on the table (CG, TPMP). The app does it for everyone, the way that leaves each of them the fewest points.
6. If the cutter left no loose card, **nobody adds cards**: the others only lay down their own melds (CG).

## K7. The points of each hand

1. Each player adds up what they have loose, the cutter too (CG, TPMP).
2. **Minus ten:** whoever cuts with all seven cards in melds takes 10 off (all). There is no minimum: a score can go below zero (TPMP).
3. **Conga:** whoever cuts with all seven cards in a single run, with no joker, wins the match on the spot (all). With a joker, it counts as minus ten (TPMP).
4. If the stock runs out, the pile, minus its top card, is shuffled and becomes the stock; if it runs out again, the hand ends without a cut and everyone adds up their loose cards (C7.4).

## K8. Going out and the rejoin

1. A player who passes 100 points is out (CG; TPMP: at 101). **Options** (CGG): 70 or 150.
2. **Rejoin:** a player who goes out comes back once, with the score of the highest player still in, if at least two are still in (TPMP, WP, CGG). **Option:** no rejoin.

## K9. End of the match

1. The match ends when only one player is still in the game (CG), or at once with a conga (K7.3).
2. If everyone goes out in a hand with no cut, the player with the fewest points wins (CGG); if tied, the one seated first.
