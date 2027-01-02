# Backgammon: rules of the game

The rules the app plays by, numbered so that the engine (`backend/app/backgammon/`) and its tests can cite them as `(B4.2)`. There is no official Argentine rulebook: backgammon isn't among the games of the Juegos Bonaerenses. These are the international rules, as [Backgammon Galore](https://bkgm.com/rules.html) explains them («Galore»), and what changes in a match to several points is taken from the [GNU Backgammon manual](https://gnubg.readthedocs.io/en/latest/rules.html) («GNU»). Each rule says where it comes from. What you can choose when you create the table is marked as an **option**.

The app is the referee: it rolls the dice, shows where each checker can go and doesn't let anyone make a play the rules don't allow. The numbers of each roll are drawn by the match before the dice move (`docs/adr/0017-dice-results-from-the-server.md`).

## B1. The pieces

1. A board with 24 triangular points, in four quarters of six. The **bar** separates the two quarters on the right from the two on the left (Galore).
2. Each player has fifteen checkers of their colour, two dice and a cup (Galore).
3. Each player numbers the points from their own side, 1 to 24. Points 1 to 6 are their **home**. One player's point 1 is the other's 24 (Galore).
4. **Option:** the doubling cube, a big die with the numbers 2, 4, 8, 16, 32 and 64 (Galore).

## B2. How it starts

1. Each player sets two checkers on their point 24, five on 13, three on 8 and five on 6 (Galore).
2. Each player rolls one die. The higher one starts, and plays their first turn with those two numbers. If they are equal, both roll again (Galore).
3. After that the players take turns, each rolling their two dice (Galore).

## B3. Moving

1. Checkers always go from the high points to the low ones, toward their owner's home (Galore).
2. Each die is one move: with a 5 and a 3 you move one checker five points and another one three, or the same checker all eight, if it can touch down in between (Galore).
3. A checker can go to an empty point, to one with checkers of its own or to one with a single rival checker. It can't touch down where the rival has two or more: that point is **closed** (Galore).
4. With a double you play the same number four times (Galore).
5. You must use both dice if you can, and all four moves of a double, or as many as you can (Galore).
6. If you can play either die but not both, you must play the higher one (Galore).
7. If you can't move at all, you lose the turn (Galore).

## B4. Hitting and coming in

1. A checker alone on a point is exposed. If a rival checker lands there, it is hit and goes to the bar (Galore).
2. If you have checkers on the bar, you must bring them in before moving any other (Galore).
3. A checker comes in through the rival's home, on the point the die says: with a 4, on your 21, which is the rival's 4. It can't come in if that point is closed (Galore).
4. If all six points of the rival's home are closed, no die can bring a checker in, and whoever has one on the bar loses the turn without rolling (common practice).

## B5. Taking checkers off

1. With all fifteen checkers in your home, you can begin to take them off the board (Galore).
2. A die takes one checker off the point with that number (Galore).
3. If there are none on that point or on a higher one, it takes one off the highest point that has any. If there are some on a higher point, you must move one of those (Galore).
4. If a checker of yours is hit while you are taking them off, you can't go on until it is back in your home (Galore).
5. The first to take off all fifteen wins the game (Galore).

## B6. What a game is worth

1. A win is worth one point (Galore).
2. **Gammon:** if the loser hasn't taken any checker off, it is worth two (Galore).
3. **Backgammon:** if they also have one on the bar or in the winner's home, it is worth three (Galore).

## B7. The match

1. **Option:** you play to 1, 3, 5 or 7 points. It starts at 3.
2. The first to reach those points wins the match. Points beyond them don't count (GNU).

## B8. The doubling cube

1. **Option:** you play with the cube or without it. It starts without it.
2. A game starts being worth 1, with the cube in the middle. The player whose turn it is may offer, before rolling, to play for double (Galore).
3. The rival may refuse, and then loses the game for what it was worth before. Or they accept, and it goes on for double (Galore).
4. Whoever accepts keeps the cube, and only they can double again (Galore).
5. A gammon and a backgammon are worth two and three times what the cube says (Galore).
6. **Crawford rule:** when a player is one point away from winning, the next game is played without doubling. After it, doubling is allowed again (GNU).
7. The cube goes up to 64, and a player can't double when the game is already worth enough for them to win the match: they would gain nothing (the app's rule).
8. There are no automatic doubles, beavers or Jacoby rule: those are for money games (GNU).
