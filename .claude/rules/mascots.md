---
paths:
  - "frontend/src/lib/mascots/**"
  - "frontend/src/lib/eggs/**"
---

# The mascots

Nocturna, the black cat, is Ignitro's mascot and comes only by night. Pochoclo, the small white dog, comes by day.
Their rules on the floor are in `docs/table-design.md` (Scenery), and why they are like this in `docs/ui-decisions/2026-12-24-nocturna-and-pochoclo.md`.

- Who they are: she is elegant and a little intimidating, with green eyes, no collar and nothing cute; he is a round white Pomeranian who only wants you to say hello.
- `visits.ts` (pure): a visit is a list of `Step`s (a pose, a mood, and how long it stays or where it walks to), `tapped` what a tap changes, `hurried` how one leaves for the other, `laneOf` the floor they have, `PLACES` where their things lie, `FIRST_MS` and `AGAIN_MS` when they come.
- `visit.svelte.ts` (`Visit`): plays the steps; whoever holds it says how long each one lasts.
- `MascotFloor.svelte`: the floor beside a table. It imports no game: the table gives it the picture of its matchbox and the elements it must keep clear of (the scoreboard, the felt, the prompt). It is each screen's own show, by its own day or night.
- `wait` and `here` on it, and `wait` and `playing` on the surprises' `FloorShow`, keep the two from being out together.
- `NocturnaAtHome.svelte`: her on the hub, with no matchbox.
- `drawing.ts` and `mascots.css`: the rigs, as strings. Every pose is in the drawing, and `data-pose` and `data-mood` on the svg say what shows. The css is global: everything under `.mascot`, every animation named `mascot-*`. Her gradients have fixed ids, so one Nocturna a page.
- A new trick: a mood in `visits.ts`, its look in `mascots.css`, and a step that uses it.
- To put them beside another game's table: a `MascotFloor` in its board layer with that game's box, and the controls over the floor must let the pointer through between their parts.
