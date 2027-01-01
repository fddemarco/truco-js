# The next games: what a game needs to be at truco's standard

Bolita, generala, escoba de 15, chinchón and conga were brought up to truco's standard ([table-design.md](table-design.md)) on 2027-01-01.
None of them is in the app's first release: `published.json` doesn't have them, and the developers' app has every game.

## What is left for them

- **Bolita:** two of its three songs aren't in the style that it plays, and it has no sound of its own for a ball found or missed.
- **Generala:** its box in the hub is drawn, not painted ([art-prompts.md](art-prompts.md) Part 5).
- **Two more songs for each game,** when there is time.
- **On a real phone:** nothing of this was tried on one, nor were the new sounds listened to by a person.
- **The release:** each game opens by itself in `/dev`, bolita first. Before that, set the numbers of its achievements: an `id` is for good.

## When a game is done

- Nothing on the felt moves or changes size in a whole game, at 1366×768, 390×844 and 360×640, with the fewest and the most players. Measure it in the browser.
- Everything that is touched is 44 px, or 40 where eight cards have to fit.
- It can be played whole by touch, by mouse and by keys, and the keys show.
- At the slowest and the fastest speed nothing is cut short, and with reduced motion nothing flies.
- The end says if you won, what you did and what comes next, with every player in it.
- It offers no hints outside its lessons.
- Every sound and every animation of an event is one that truco has, or has its reason in `ui-decisions/`.

The games still to do: casita, chancho, canasta and burako on `CardTable`; domino, damas, backgammon, ludo, naval and palabras with the rest of the kit.
