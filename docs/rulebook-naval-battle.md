# Naval battle: rules of the game

The rules the app plays by, numbered so that the engine (`backend/app/naval/`) and its tests can cite them as `(N4.2)`. There is no official Argentine rulebook: naval battle isn't among the games of the Juegos Bonaerenses. It is played with a boxed game or with pencil and paper, and the two differ, so the app lets you choose. The sources are [Ruibal](https://ruibalgames.com/wp-content/uploads/2015/11/Reglas-Batalla-Naval.pdf)'s box ("Ruibal"), the paper game's sheet from the [Junta de Andalucía](https://blogsaverroes.juntadeandalucia.es/hudeca1/files/2020/05/3.-HUNDIR-LA-FLOTA.pdf) ("paper") and [Wikipedia](https://en.wikipedia.org/wiki/Battleship_(game)) ("Wikipedia"). What none of them says comes from common practice. Each rule says where it comes from. What you can choose when you create the match is marked as an **option**.

The app is the judge: it answers miss, hit or sunk for each player, so nobody can make a mistake or lie.

## N1. What you play with

1. Two play, each with their own sea: a board of 10 by 10. Rows go from A to J and columns from 1 to 10 (Wikipedia).
2. Each player sees their ships and their shots on the rival's sea, never the rival's ships (Ruibal, paper).
3. **Option:** the fleet, the same for both. The classic one is five ships: a carrier of 5 cells, a battleship of 4, a cruiser of 3, a submarine of 3 and a destroyer of 2 (Wikipedia). The notebook one is ten: one battleship of 4, two cruisers of 3, three destroyers of 2 and four launches of 1 (paper; the names are the app's).

## N2. Placing the fleet

1. Before the start, each player places every ship of their fleet (Ruibal, paper).
2. Ships lie straight, across or down, never diagonally, and whole inside the board (Ruibal, paper).
3. Two ships can't be on the same cell (Wikipedia).
4. **Option:** ships don't touch, neither by a side nor by a corner: there is water around each one (paper). That is how it starts; they can be allowed to touch.
5. Both place at the same time. Once a player says "Ready", their ships can't move any more (Ruibal).

## N3. The turn

1. Who starts is drawn. With the box, whoever says "Ready" first starts (Ruibal); in the app that would reward haste, and a bot is always ready first.
2. Whoever has the turn shoots at a cell of the rival's sea: a letter and a number (Ruibal, paper).
3. Nobody shoots at the same cell twice (common practice).

## N4. The shots

**Option:** how many shots a turn has. It starts on "Hit again".

1. One each: one shot a turn, hit or miss (Ruibal).
2. Hit again: whoever hits or sinks shoots again, and the turn passes with a miss (paper).
3. Salvo: as many shots a turn as ships of your own afloat. All are chosen and go together, and only then do you learn what each one did (Wikipedia).
4. If fewer cells than shots are left in a volley, you shoot at the ones left (common practice).

## N5. Miss, hit and sunk

1. Every shot is answered: miss if there was nothing, hit if there was part of a ship (Ruibal, paper).
2. A hit doesn't say which ship it is (paper). In Ruibal's box it does.
3. A ship with every cell hit is sunk, and the answer says which one it was (Ruibal).
4. When ships don't touch (N2.4), around a sunk one there is only water: the app marks it and doesn't let you shoot there (common practice).
5. Nobody but their owner sees the ships afloat, not even someone watching the game. The rival's browser never receives them.

## N6. The end

1. The first to sink the whole rival fleet wins (Ruibal, paper).
2. It ends at once: the other player doesn't get one more turn, even if they started second (Ruibal, paper).
3. At the end both fleets are shown (common practice).
