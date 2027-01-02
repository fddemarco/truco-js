# The story comes first, and opens the other bots

Franco asked for the first game to be the story, and for the rest of the bots to open as the player goes on with it.
A new player used to land on a home with four ways to play, and the local match sat them against the champion.

- **Choosing a name leads to the story**, only from a home: whoever arrives by a link goes where the link goes.
- **The story is the first sign of truco's home**, over the local match. It says "Go on with the story" once it has begun.
- **the local match is shut until chapter 1 is over**, and says so. Skipping the comics and the lesson counts: whoever knows how to play is two taps away from it.
- **A bot opens when the player beats a rival who plays like it**, in a league's match or its series, or wins that league. So each rival is a prize, not only each league.
- **Two are open from the first day,** Random and Envido lover: there is always somebody to play against while a trip or a rest of the story goes by.
- **The four styles that no rival has** open with a rival of the story of a similar temper (`EXTRA` in `lib/story/opens.ts`), so that no bot is left without a way in.
- **A shut bot is in the menu, with a lock and who opens it.** Hiding them would hide what there is to win. The short list has the open ones and only the next to open.
- **The bot offered is the strongest one open,** and the dice choose among the open ones.
- **With partners the locks are the same,** by the style of play, whatever the signals. Building a bot of your own opens when every style is.
- **Rooms online have no locks,** nor do the lessons' practice games: one is for playing with other people, and the other has the rival that the lesson needs.
- **It is all behind the `story` flag.** Without it every bot is open and the home is as it was.

Like the avatars, the locks are only on the device ([the record](../adr/2026-12-27-avatars-are-won-on-the-device.md)): nobody else is worse off if somebody opens them all.
