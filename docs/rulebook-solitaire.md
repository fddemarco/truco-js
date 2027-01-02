# Solitaire: rules of the game

The rules the app plays by, numbered so that the engine (`frontend/src/lib/solitaire/`) and its tests can cite them as `(S3.1)`. It is the classic seven-column solitaire (Klondike) played with the Spanish deck. It has no official rulebook. What the app lets you choose is marked as an **option**.

Klondike is played with English cards and alternates colours: a red one on a black one. The Spanish deck has four suits without two colours, so the rule of the columns is adapted: each card goes on one of **another suit**. Other solitaires with this deck make the same change, such as [Solitario Español](https://apps.apple.com/us/app/id568973804) and [iSolitario Español](https://apps.apple.com/es/app/isolitario-espa%C3%B1ol/id1331631805), which also has seven columns, 40 or 48 cards, and a stock turned one or three at a time. Splitting the suits into two colours (coins and cups against swords and clubs) would have meant remembering a division that the cards don't show.

## S1. The deck

1. It is played with the Spanish deck, without jokers. One person plays.
2. There are 48: each suit runs from the ace to the nine and goes on with the jack (10), the knight (11) and the king (12). Unlike in truco, **the eights and the nines are in**: no number is skipped.

## S2. The deal

1. Seven columns are laid out: one card in the first, two in the second and so on up to seven in the last. Only the last card of each column is face up.
2. The cards left over are the **stock**, face down: there are 20.
3. The app only deals solitaires that can be won: before dealing it looks for a way to solve it, and shuffles again if it finds none.

## S3. The columns

1. Cards go down in a column, each one on a card of **another suit**: on the 7 of coins goes a 6 of cups, of swords or of clubs, but not the 6 of coins.
2. You can move the last card of a column, or a run: a face-up card with every card on top of it.
3. When a face-down card is left last, it is turned over.
4. Only a **king** goes in an empty column, alone or with its run.
5. The last card of a pile can go back to a column where it fits.
6. In the app, a tap takes a card to the first place it fits: its pile, else a column, else an empty column. Drag it to choose the place.

## S4. The piles

1. There are four **piles**, one per suit. Each starts with the ace and goes up one card at a time, always in the same suit, to the king.

## S5. The stock and the waste

1. Cards are turned from the stock onto the **waste**, one at a time. **Option:** three at a time.
2. Only the last card of the waste can be played. Playing it frees the one under it.
3. When the stock runs out, the whole waste is turned over, without shuffling, and you start again. There is no limit.

## S6. The end

1. You win when the four piles reach the king.
2. When no card can be turned over, go up to its pile or be played from the waste any more, not even by moving the face-up cards around first, there is nothing useful left to play. The app says so, and you can undo or start another game.
3. Once no card in the columns is face down and everything can go up, the "Finish" button takes the cards to their piles.

## S7. Help

1. You can undo back to the start, as many times as you like.
2. The hint is the next move of a way that wins. The app looks for it knowing the face-down cards too, so it can tell you the game can no longer be won from there.
3. You can start the same deal over. It counts as the same game.
4. The clock starts with your first move and stops while you are away from the page. Your games, best time and fewest moves are kept on this device, separately for each way to play.

## How hard it is

Measured with the app's solver (`solver.ts`), looking at up to 5,000 positions a deal, on 300 random deals of each way to play. "Without thinking" is a player who always makes the first move they see, on 400 deals that can be won.

| Stock | Deals with a solution found | Wins without thinking |
| --- | --- | --- |
| one at a time | 94% | 23% |
| three at a time | 90% | 10% |
