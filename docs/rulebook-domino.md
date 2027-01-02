# Domino: rules of the game

The rules the app plays by, numbered so that the engine (`backend/app/domino/`) and its tests can cite them as `(D5.2)`. There is no official Argentine rulebook: domino isn't among the games of the Juegos Bonaerenses. These rules start from the ones in [Ruibal](https://ruibalgames.com/wp-content/uploads/2020/02/Reglas-Domino.pdf)'s box ("Ruibal"), which are for playing each for themselves. The game in pairs, which Ruibal doesn't describe, follows the Latin partnership domino of [Pagat](https://www.pagat.com/domino/line/partnership.html) ("Pagat"). Each rule says where it comes from. What you can choose when you create the match is marked as an **option**.

The app is the judge: it refuses a tile that doesn't fit, and passes by itself when there is nothing else to do.

## D1. Tiles

1. The 28 tiles of the double-six set: every pair of numbers from 0 (blank) to 6, once (Ruibal).
2. A tile's points are the sum of its two numbers. The double blank is worth 0 (common practice).

## D2. Players

1. **Option:** heads up, three or four players, each for themselves (Ruibal), or pairs, two against two with partners facing each other (Pagat).
2. In the app, the turn always passes to the next seat.

## D3. The deal

1. Each for themselves: seven tiles each with two players; with more, eight minus the number of players: five each for three, four each for four (Ruibal). The rest stay face down: the boneyard.
2. In pairs: seven each. Every tile is dealt and there is no boneyard (Pagat).

## D4. The start

1. Each for themselves: whoever holds the highest double opens with it. If nobody holds a double, the highest tile opens: the 6-5, then the 6-4, and so on (Ruibal).
2. In pairs: the double six opens the first hand. In the next ones, the player after the last opener opens, with any tile (Pagat).

## D5. The turn

1. Each player puts a tile at one of the two ends of the line, the same number against the end's (Ruibal). Doubles lie across the line; they open no new ends (Pagat).
2. If you can play, you must (Pagat).
3. If you can't, you draw from the boneyard, one tile at a time, until you get one you can play (Ruibal). Whoever can play doesn't draw (common practice).
4. The boneyard is never emptied: two tiles always stay with two players, and one with more (Ruibal).
5. If you can neither play nor draw, you pass (Ruibal: you say "pass!").

## D6. The end of the hand

1. Domino: whoever puts down their last tile wins the hand (Ruibal). In pairs, their pair does (Pagat).
2. Block: if nobody can play any tile, the hand is closed (Ruibal). In the app it closes as soon as no tile is left to play at either end, even with tiles in the boneyard.
3. In a block, whoever holds the fewest points wins (Ruibal). In pairs, both partners' points are added (Pagat).
4. If the lowest is a tie, nobody wins the hand or scores (Pagat).

## D7. Points

1. With domino, the winner scores the points of the tiles the others are left with (Ruibal). In pairs, only the rival pair's (Pagat).
2. In a block, each for themselves: the winner scores the difference between each rival's points and their own (Ruibal). In pairs, all of the rival pair's points (Pagat).

## D8. The match

1. The first to reach 100 points wins (Ruibal). **Option:** 50 points (Ruibal).
