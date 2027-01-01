# Every game ends like truco

Only truco told you whether you had won. The others had each its own panel, with the winner's name or the last count.

- **One screen** (`EndScreen.svelte`): the result, the score, where to go next and what stood out, with gold for a win and cards face down for a loss. Truco's looks as it did.
- **Each game says what stood out** in its `summary.ts`: up to five tiles, each with a player's face. Nobody gets a tile for having none of something.
- **The bolita has nobody to beat,** so its end is a win only when it is a record. Otherwise it says how far the record was.
- **The medals of the tiles are those of the achievements:** what was good in a game is what adds up over many.
- **The home of these games is truco's too:** the painted box on the bar's table, the ways to play as signs, and a card for each thing one level down.
- **The keys are written on their buttons,** on a computer, and Tab hides them, as in truco.
- **The bolita's options are in its menu,** not beside the two buttons of every round. Its speed is its difficulty, so the settings don't offer the table's there.
