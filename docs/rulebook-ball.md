# Where's the ball?: rules of the game

The rules the app plays by, numbered so that the code (`frontend/src/lib/ball/`) and its tests can cite them as `(B2.1)`. There is no official rulebook: the game is known as a street swindle, in which the ball is taken out of the cup unseen. Here it is a game of attention, and B2 says what the app promises so that it can always be won by watching. The speeds, the lengths, the game (B3 and B4) and Party mode (B7) are the app's decisions.

The app shows these same rules at `/ball/rules`, in Spanish and in English (`frontend/src/lib/ball/rules/`). When one changes, all three texts change.

The browser decides the shuffle, so somebody who looks inside the page can know where the ball is. That is enough for playing alone; an online ranking would need something else (ADR 0016).

## B1. The table

1. Three to seven enamel cups, upside down in a row, and one ball.
2. The ball goes into a cup in plain sight. From then on **it never leaves its cup**: it only moves because the cup moves.
3. Each round starts with the ball where the last one left it.

## B2. The shuffle

1. **The whole shuffle is decided before the first move.** Nothing you do changes it, and where the ball ends comes only from following the swaps. If you follow the cup, you win.
2. A swap: two cups trade places, one passing in front and the other behind. They are three places apart at most, and a swap never undoes the one before it.
3. **Two at once:** with four cups or more you can choose to have two pairs swap together whenever there is room. The pairs never cross.
4. Between two frames on the screen a cup never moves more than half a place, so it can't be taken for its neighbour. If the device stutters, the shuffle slows down: nothing is skipped.
5. The camera doesn't move while the cups do.

## B3. The speed

1. You choose it at the start: Calm, Normal, Fast or Lightning. Each has a starting speed and a top speed.
2. During the game the speed goes up with every ball you find, up to the top speed.
3. Each shuffle does the same on a small scale: it starts slower and builds up to the round's speed.
4. A swap between cups far apart takes longer than one between neighbours.

## B4. The game

1. You choose the cups, the speed, how long the shuffle is (Short, Medium or Long) and whether two swaps happen at once.
2. Each ball you find counts one. With more balls found, the shuffle gets longer too.
3. A miss doesn't change the speed. The third miss ends the game.

## B5. The glass replay

1. After choosing you can watch the same shuffle again with glass cups: first backwards, to where it began, and then as it was.
2. It costs nothing and changes nothing.

## B6. What is kept

1. The game and the record for each set of options are kept on this device.
2. If you leave in the middle of a round, the same shuffle is played from the start when you come back.

## B7. Party mode

1. It is an option of the game: things happen in the middle of the shuffle. The surprises come from a shuffled deck with one of each, made again when it runs out. The first round is a plain one; after it there is one surprise a round, two from the sixth and three from the eleventh. One that doesn't fit the table waits in the deck.
2. **The surprises are decided before the first move too,** and they happen between two swaps, with the cups standing at their places. They never touch a cup with a ball, so watching always wins. Each one says its name when it shows up.
3. The surprises:
   - **More balls:** two balls go in, or three with six cups or more. You choose as many cups as there are balls; until you choose the last one, tapping a cup again takes it back. Every ball found counts one, and missing any is a single miss.
   - **Colours change:** the cups are painted at the start and twice more during the shuffle, and each one always gets another colour.
   - **Beer:** a mug of beer falls on the felt and the cups slide: the rest of the shuffle is faster.
   - **Kick:** a boot takes an empty cup away and the others close the row. With three cups it comes after the last swap.
   - **One more cup:** an empty cup drops into the row. With seven there is no room.
   - **Blackout:** the light is out until the shuffle ends. The cups can still be seen, just.
4. Before the next round the table is put in order in plain sight: the other balls, the colours and the beer go, and the row has the cups you chose again. The orange ball stays in its cup. The glass replay shows the balls and the cups that come and go, and nothing else.
5. It has its own record for each set of options.
