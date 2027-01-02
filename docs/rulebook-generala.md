# Generala: rules of the game

The rules the app plays by, numbered so that the engine (`backend/app/generala/`) and its tests can cite them as `(G4.2)`. There is no official Argentine rulebook: generala isn't among the games of the Juegos Bonaerenses. These are the rules of the classic generala in [Ruibal](https://ruibalgames.com/wp-content/uploads/2015/10/Reglas-de-juego-–-Generala-Real.pdf)'s box ("Ruibal"), with what Ruibal doesn't say taken from [Wikipedia](https://en.wikipedia.org/wiki/Generala) ("Wikipedia") or from common practice. Each rule says where it comes from. What you can choose when you create the match is marked as an **option**.

The app is the judge: it rolls the dice, counts the points and never lets a box be used twice. The numbers of each roll are drawn by the match before the dice move; the dice that roll on the screen land on those numbers (`docs/adr/0017-dice-results-from-the-server.md`).

## G1. What you play with

1. Five ordinary dice, 1 to 6, and a cup (Ruibal).
2. Each player has a column on the sheet, with a box for each game: the six numbers, straight, full house, poker and generala (Ruibal).
3. **Option:** one more box, the double generala (Ruibal: "it is optional"). It is on by default.

## G2. Players

1. Two to six, each for themselves. Ruibal says two or more; the app's table has six seats.
2. Who starts is drawn, and the turn always passes to the next seat. With real dice, whoever rolls the most points starts (Ruibal).

## G3. The turn

1. A turn starts with a roll of all five dice (Ruibal).
2. There are up to three rolls a turn (Ruibal). After the first and the second, the player sets aside the dice to keep and rolls the others again.
3. A die set aside can be rolled again on the next roll (common practice).
4. The three rolls needn't be used: you can write after any of them (Wikipedia).

## G4. The games

1. Numbers, 1 to 6: the dice of that number are added up. Three fours written in the 4 are 12 (Ruibal).
2. Straight, 20 points: 1-2-3-4-5, 2-3-4-5-6 or 3-4-5-6-1 (Ruibal).
3. Full house, 30 points: three dice of one number and two of another (Ruibal). Five alike are not a full house (common practice).
4. Poker, 40 points: four dice alike (Ruibal). Five alike also count as a poker (common practice).
5. Generala, 50 points: five dice alike (Ruibal).
6. Double generala, 100 points (Wikipedia; Ruibal gives it 50): another generala, once the generala's box is written with its points. If the generala is crossed out, the double can't be made (common practice).

## G5. Served games

1. A straight, a full house or a poker that comes on the turn's first roll, with all five dice, is served and worth 5 points more (Ruibal).
2. A served generala wins the match at once, even if the generala is already written (Ruibal).

## G6. Writing

1. Every turn ends by writing in a free box of your own column. You can't pass without writing (common practice).
2. Each box is used only once (common practice).
3. If the dice don't make the game of the box you choose, the box is crossed out: it is worth 0 (common practice). A number that didn't come up is also written with 0.
4. The player chooses the box: it needn't be the one worth the most (common practice).

## G7. The end

1. The match ends when every column is full: ten turns each, or eleven with the double generala.
2. Whoever has the most points wins (Ruibal).
3. On a tie, everyone with the highest score wins. Ruibal breaks it with another match.
