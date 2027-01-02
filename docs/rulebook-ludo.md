# Ludo: rules of the game

The rules the app plays by, numbered so that the engine (`backend/app/ludo/`) and its tests can cite them as `(L4.2)`. There is no official Argentine rulebook, and the one in [Ruibal](https://ruibalgames.com/wp-content/uploads/2015/01/Reglas-LUDO-Linea-Azul-6117-3.pdf)'s box ("Ruibal") is for another game, with crown and feather dice. These are classic one-die ludo's, as [Wikipedia](https://en.wikipedia.org/wiki/Ludo) tells them ("Wikipedia"), with what Wikipedia leaves open taken from common practice. Each rule says where it comes from. What you can choose when you create the match is marked as an **option**.

The app is the referee: it rolls the die, allows no forbidden move and passes the turn by itself. The number of each roll is drawn by the match before the die moves (`docs/adr/0017-dice-results-from-the-server.md`).

## L1. Equipment

1. A cross-shaped board with a track of 52 squares and four colours. Each colour has its home, its start (the square it comes out on), a home stretch of five squares and the goal, in the middle (Wikipedia; the 52 squares, common practice).
2. Four tokens per player, which start in the home (Wikipedia). **Option:** two tokens, for a shorter game.
3. An ordinary die, from 1 to 6.
4. Eight squares are safe: the four starts and the four with a star, eight squares after each start (the star, from the variants Wikipedia describes; the starts, common practice).

## L2. Players

1. Two to four, each for themselves. Two players sit at opposite colours (common practice).
2. Who starts is drawn, and the turn goes round in the direction of play, clockwise. With a real die, the highest roll starts (Wikipedia).

## L3. The turn

1. The player rolls the die and moves a single token, as many squares as it shows (Wikipedia).
2. It takes a 6 to bring a token out of the home. The token stops on the start (Wikipedia).
3. A player who can move must move. One who can't move any token passes (common practice). When there is only one possible move, the table makes it.
4. A 6 rolls again, after moving or if no move was possible (Wikipedia).
5. On the third 6 in a row the turn ends without moving (Wikipedia).
6. **Option:** taking a token or getting one to the goal rolls again (Wikipedia mentions it among house rules). On by default. A move never earns more than one roll.

## L4. Taking tokens

1. A token that ends its move on a rival token's square takes it: the rival goes back to its home (Wikipedia).
2. Nothing is taken on a safe square: tokens of several colours share it (common practice).
3. No other colour enters a final straight, so nothing is taken there (Wikipedia).
4. Going past a rival token doesn't take it (common practice).

## L5. Barriers

1. **Option:** two or more tokens of the same colour on a square are a barrier, and no rival token can land on it or go past (common practice; on Wikipedia the token that lands on one goes back to its home). On by default. Without it, a token that lands on several rivals takes them all.
2. A player's own tokens go past the barrier and join it (common practice).
3. A barrier on another colour's start doesn't stop its tokens from coming out (the app's rule, so nobody is locked in).

## L6. The goal

1. After going round, the token turns into its colour's home stretch: it never passes its start twice (Wikipedia).
2. The goal takes the exact number. A token that would go too far can't move (Wikipedia; in Ruibal it bounces back).

## L7. End of the game

1. The first to get all their tokens to the goal wins (Wikipedia). The game ends there.
2. The others are ranked by the tokens they got home and, if tied, by how far the rest have gone (the app's rule).
