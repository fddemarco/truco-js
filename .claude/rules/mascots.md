---
paths:
  - "frontend/src/lib/mascots/**"
---

# The mascots

Nocturna, the black cat, is Ignitro's mascot and comes only by night. Pochoclo, the small white dog, comes by day.
Where there is a shop he is sold in it, and until the player has him Nocturna comes by day too (`visitorAt` in `shop/purse.svelte.ts`).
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
- `NocturnaAtHome.svelte`: her on the hub, with no matchbox. With the flag `petsAtHome` (the app for phones) it is `PetAtHome.svelte` instead, on a phone too: the pets chosen in the shop, one by day and one by night, or where there is no shop the two of them.
- `pets/*.ts`: every pet, a file each, with its css beside it when it has its own. Nothing lists them (`RIGS` in `rigs.ts` finds them): its name, its drawing, which part of it looks over a box's edge, and its `manner`.
  `kit.ts` has what their drawings share, and the classes that `mascots.css` moves for all of them. Its trick is the mood `trick`, in its own css.
- `acts.ts` (pure): what a pet can do on the home screen, as lists of `HomeStep`s, and what a `Manner` is: how it walks, rests, is found and takes a tap, and its `acts`, done in turn.
- `home.ts` (pure): what it does next, and where there is room for it. `PetLife.svelte` measures the page and draws it.
  The page is the nearest `data-pet-table`, and the boxes to hide in are the covers marked `data-box`: whatever moves on the hub, the pet finds them.
- `MascotDrawing.svelte`: any of them, drawn in a coat (`coats.ts`); `Mascot.svelte` adds the tap and the eyes that follow.
- `drawing.ts` (Nocturna and Pochoclo) and `mascots.css`: the rigs, as strings. Every pose is in the drawing, and `data-pose` and `data-mood` on the svg say what shows. The css is global: everything under `.mascot`, every animation named `mascot-*`. Her gradients' ids are made each drawing's own by `MascotDrawing`.
- **Walking:** a foot on the floor never slides. Whoever moves a pet sets `--speed` on it (the units of the drawing a second that it really goes at), and its css says the floor that a cycle of its legs covers, `--stride`: twice `--reach` over the part of the cycle that a foot is down (0.6 in `mascot-step`, 0.38 in `mascot-run`). Change one and change the other.
  Legs whose hips are under the body are `leg` in `kit.ts`; those with joints that show are a `Limb` of `gait.ts`, which works out their keyframes. Legs go outside the `bob`, or a foot on the floor goes up and down with the body; a `Limb` inside it has to know its `rise`.
- **Looking around:** a head turns by layers, `ears`, `face` and `snout` (`kit.ts`; the mascots' are in `drawing.ts`), each going `--by`, as far as it is near, and leans with `tilts`. A pet's css says how far, how long it takes (`--look` sitting, `--glance` walking) and if it moves as a bird does (`--around`, `--leaning`). What is drawn on a face goes in one of the layers, and none may go past the head's edge.
- A new trick: a mood in `visits.ts`, its look in `mascots.css`, and a step that uses it.
- Beside a new game's table: a `<MascotFloor>` in its scene and `data-solid` on its felt, board or rack (or `ceiling`). `MascotFloor.test.ts` fails without them. A layer over the floor must let the pointer through between its parts, or they can't be tapped.
