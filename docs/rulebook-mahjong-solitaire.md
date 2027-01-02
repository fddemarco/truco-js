# Mahjong solitaire: rules of the game

The rules the app plays by, numbered so that the code (`frontend/src/lib/mahjong/`) and its tests can cite them as `(M2.1)`. Mahjong solitaire has no official rulebook: these are the rules of its best-known version, the one with the turtle layout ([Mahjong solitaire](https://en.wikipedia.org/wiki/Mahjong_solitaire) on Wikipedia describes the 144 tiles and when one is free, and cites an analysis of ten million turtles dealt at random in which about 3% couldn't be won). The layouts, the help and the time (M3 to M6) are the app's decisions.

The app shows these same rules at `/mahjong/rules`, in Spanish and in English (`frontend/src/lib/mahjong/rules/`). When one changes, all three texts change.

## M1. The tiles

1. The set has 144 tiles. Three suits numbered 1 to 9 (dots, bamboos and characters), four tiles of each.
2. The four winds (east, south, west and north) and the three dragons (red, green and white), four tiles of each.
3. Four flowers and four seasons, one tile of each.
4. The 1 of bamboos is a bird. The white dragon is a blue frame.

## M2. Taking a pair

1. A tile is **free** when nothing lies on top of it, not even partly, and its left or its right side is open. Tiles above or below it in its own layer don't block it.
2. You take two free tiles that match: two of the same. Any flower matches any other flower, and any season any other season.
3. Tap one, then the other. If the second doesn't match, it becomes the one picked.
4. You win when no tile is left. If there are tiles left and no free pair, the game is stuck: you can shuffle, undo or start again (M5).

## M3. The layouts

1. The tiles are stacked in a layout, in layers. The app has five: Turtle (the classic), Pitch (a football ground) and Mate (a mate gourd), with 144 tiles; Sol de Mayo (the sun on the Argentine flag), with 100; and Obelisk (the one in Buenos Aires), with 72.
2. Layouts with fewer than 144 tiles use pairs drawn at random from the whole set.
3. How hard each layout says it is comes from how often playing at random clears it: more than half the time for the easy ones, less than a quarter for the hard ones.

## M4. The deal

1. **Every deal can be won.** The app builds them backwards, from the empty table, a pair at a time.
2. That doesn't mean every way works: take the wrong pair and the game can get stuck.

## M5. Help

1. **Hint:** marks a free pair. Not just any: the app plays the rest of the game many times and picks the pair that clears the table most often.
2. **Shuffle:** the tiles left swap places, and what is left can be won again. The last tiles can't be shuffled when they are on top of each other.
3. **Undo:** puts the last pair back, as many times as you like, up to the last shuffle.
4. **Start this deal again:** the same tiles in the same places.
5. **Free:** dims the blocked tiles. You can turn it off.

## M6. Time

1. The clock starts at the first tap and stops while the app is out of sight.
2. A layout's best time is that of a game won with no hints and no shuffles, on a new deal. Undoing and dimming the blocked tiles are fine.
3. The game and the times are kept on this device.
