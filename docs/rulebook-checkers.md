# Checkers: rules of the game

The rules the app plays by, numbered so that the engine (`backend/app/checkers/`) and its tests can cite them as `(D4.5)`. This is checkers (draughts) as it is played in Argentina: a piece takes only forward, a king runs along the whole diagonal, and you have to take as many as you can. It isn't the American game, where the king moves one cell at a time, nor the international one, where a piece takes backward too.

There is no official Argentine rulebook for the board of 8 by 8. The sources are Ruibal's box ([green line](https://ruibalgames.com/wp-content/uploads/2020/06/Reglas-Damas-Americanas-Li%CC%81nea-Verde.pdf) and [blue line](https://ruibalgames.com/wp-content/uploads/2015/01/Reglas-DAMAS-LINEA-AZUL-6118.pdf), "Ruibal") and the checkers rulebook of the [Juegos Bonaerenses](https://juegos.gba.gob.ar/wp-content/uploads/2026/reglamentos/especificos/deportes_adultos_mayores/damas.pdf) ("Bonaerenses"), which is played on 10 by 10 but takes in the same way. What neither says comes from common practice. Each rule says where it comes from. What you can choose when you create the match is marked as an **option**.

## D1. Board and pieces

1. Two play, on a board of 8 by 8 (common practice). The Bonaerenses use one of 10 by 10, with fifteen pieces each.
2. Only the dark cells are played on (Ruibal). The board is set with the longest dark diagonal at each player's left (Bonaerenses).
3. Each player has twelve pieces, on the dark cells of their first three rows (Ruibal).

## D2. Who starts

1. The colours are drawn (Ruibal, Bonaerenses) and the white pieces start (common practice). In Ruibal's box they are red and black, and red starts.

## D3. Moving

1. A piece moves diagonally, one cell, always forward (Ruibal, Bonaerenses).

## D4. Taking

1. A piece takes a rival's one next to it, diagonally, by jumping over it to the cell behind, which has to be free (Ruibal, Bonaerenses).
2. A piece takes forward only (Ruibal).
3. If it can take another from where it landed, it goes on in the same move until it can't any more (Ruibal, Bonaerenses).
4. What was taken leaves the board when the move ends, and the same piece can't be jumped twice (Bonaerenses).
5. Taking is compulsory. If there is more than one way, it has to be the one that takes the most pieces (Ruibal). If they take the same number, the one that takes the most kings (Bonaerenses: a king is worth double). And if they are still equal and one is with a king, the king takes (Ruibal, Bonaerenses).

## D5. The king

1. A piece that reaches the last row is crowned king (Ruibal, Bonaerenses). The move ends there: the king moves on the next turn (Bonaerenses).
2. The king moves diagonally, forward or backward, as many free cells as it likes (Ruibal).
3. It takes from afar: any rival on its diagonal with the cell behind free. It lands on any of the free cells that follow, and from there it can turn to go on taking (Ruibal).

## D6. Huffing

**Option:** “With huffing”, as at the kitchen table. The Bonaerenses don't use it: there the rival demands that the move be corrected. “Compulsory” is the default, and the app allows nothing else.

1. A player who can take may not do it, or take fewer than they should.
2. Then the rival, on their turn, can huff one of the pieces that had to take: it leaves the board, and then they make their move (Ruibal). Huffing isn't moving.
3. If they move without huffing, the right is gone (Ruibal).

## D7. End of the match

1. Whoever takes all the rival's pieces, or leaves them without a move, wins (Ruibal).
2. One king against one is a draw, unless the one to move can take the other. Two kings against one are a draw if they don't take it in five moves (Ruibal).
3. It is a draw if each player makes twenty moves in a row with nothing taken and no piece advanced. Ruibal and the Bonaerenses count twenty moves for three kings against one; the app counts them in any ending.
4. It is a draw if the same position, with the same player to move, comes up three times (common practice).
