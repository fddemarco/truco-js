---
paths:
  - "frontend/src/lib/mascots/**"
---

# The mascots

Nocturna, the black cat, is Ignitro's mascot and comes only by night. Pochoclo, the small white dog, comes by day.
They visit every game's table.
Their rules on the floor are in `docs/table-design.md` (Scenery), and why they are like this in `docs/ui-decisions/` (`grep -ril nocturna docs/ui-decisions`).

- Who they are: she is elegant and a little intimidating, with green eyes, no collar and nothing cute; he is a round white Pomeranian who only wants you to say hello.
- `visits.ts` (pure): a visit is a list of `Step`s (a pose, a mood, and how long it stays or where it walks to), `tapped` what a tap changes, `hurried` how one leaves for the other, `laneOf` the floor they have, `PLACES` where their things lie, `FIRST_MS` and `AGAIN_MS` when they come.
- `visit.svelte.ts` (`Player`, `Visit`): plays the steps; whoever holds it says how long each one lasts.
- `MascotFloor.svelte`: the floor beside a table. It imports no game: the table says which one it is (`game`, `gameId`), when it is `over`, and at most what they stay `beside` (truco's scoreboard). It is each screen's own show, by its own day or night.
- `floor.ts` (`solids`): what is taken on the screen, read from the page itself: images, drawings, controls, words, and whatever is marked `data-solid`.
  A 3D table's board is one canvas, so it gives its dock as the `ceiling`: all the floor over it is taken.
- `boxes.ts` (`boxArt`): any game's matchbox, from the label the hub prints on it, so a new game has its own with nothing to draw.
- `wait` on it keeps them away while the player has something to follow (bolita's cups).
- `NocturnaAtHome.svelte`: her on the hub, with no matchbox. With the flag `petsAtHome` (the app for phones) it is `PetAtHome.svelte` instead: the pet chosen in the shop, or the two of them by their hours, on a phone too.
- `home.ts` (pure): what a pet does on the home screen, as lists of `HomeStep`s, and where there is room for it. `MANNERS` has each pet's: how it walks, rests, is found, and its `acts`, done in turn. `PetLife.svelte` measures the page and draws it.
  The page is the nearest `data-pet-table`, and the boxes to hide in are the covers marked `data-box`: whatever moves on the hub, the pet finds them.
- `rigs.ts`: each pet's drawing, its name, and which part of it looks over a box's edge.
- `MascotDrawing.svelte`: any of them, drawn in a coat (`coats.ts`); `Mascot.svelte` adds the tap and the eyes that follow. `carpincho.ts` is the shop's first pet.
- `drawing.ts` and `mascots.css`: the rigs, as strings. Every pose is in the drawing, and `data-pose` and `data-mood` on the svg say what shows. The css is global: everything under `.mascot`, every animation named `mascot-*`. Her gradients' ids are made each drawing's own by `MascotDrawing`.
- A new trick: a mood in `visits.ts`, its look in `mascots.css`, and a step that uses it.
- Beside a new game's table: a `<MascotFloor>` in its scene and `data-solid` on its felt, board or rack (or `ceiling`). `MascotFloor.test.ts` fails without them. A layer over the floor must let the pointer through between its parts, or they can't be tapped.
