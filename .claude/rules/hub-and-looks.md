---
paths:
  - "frontend/src/lib/hub/**"
  - "frontend/src/lib/look/**"
  - "frontend/src/lib/theme*"
  - "frontend/src/night.css"
  - "frontend/src/routes/+page.svelte"
  - "frontend/src/routes/truco/+page.svelte"
---

# The hub, day and night, and the looks

Their rules are in `docs/table-design.md`: The hub, Day and night, Looks. This is where each thing is.

## The hub (`lib/hub/`)

- A game's box is its own: `lib/<id>/label.ts` is the label printed on it, drawn with `press.ts`, and once it has a painted picture, `painted.json` says its shape and size.
- `bar-table.css` is the wood behind the hub and truco's home: the page's own background, under `data-floor="wood"` on `<html>`.
- The title is the app's name in matches: `matches.ts` has only the letters the titles use (`canSpell`).

## Before the first paint

`app.html` sets the floor (`floorAt`) and day or night (`theme.svelte.ts`) with the same rules as the app, copied by hand: change both. `floor.test.ts` and `theme.test.ts` run that script.

## Day and night

`data-theme="night"` on `<html>`, with its colours in `night.css`. Inner pages take the palette of `.theme-table` by night.

## The looks (`lib/look/`, `data-look` on `<html>`)

- `table.css` has a variable for everything a table is made of, with the classic values.
- **A theme** is another value for each variable: a block in `themes.css`, a name in `LOOKS` (`profile.svelte.ts`) and its text (`look.<name>`).
- **Arcade** dresses only the card games, all in `arcade.css`. No component knows about it. A game's three colours are the `paint` of its entry.
