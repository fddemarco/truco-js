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

- **Day and night, and the games' look** are two settings.
  Night (`frontend/src/lib/theme.svelte.ts`, `src/night.css`, `data-theme="night"` on `<html>`) follows the device until the player chooses, with a button in the homes' corner and the pages' bar.
  The look (`frontend/src/lib/look/`, `data-look` on `<html>`, classic by default, Ajustes > Estilo or a table's settings) is classic, a theme or arcade.
  A theme dresses every game, and is only another value for each variable of `table.css`: a block in `themes.css`, a name in `LOOKS` (`profile.svelte.ts`) and its two texts (`look.<name>`, `look.<name>Hint`).
  The arcade look dresses only the card games, all in `arcade.css`: no component knows about it, and it is the same by day and by night.
  Rules in `docs/table-design.md`, Day and night and Looks.

## Frontend

- `frontend/src/lib/hub/`: the hub's drawings, truco's home's too: bar-table.css (the wood behind both, day and night: the page's own background, under `data-floor="wood"` on `<html>`) + floor.ts (`floorAt`: which pages are on it;
  app.html applies the same rule before the first paint, and floor.test.ts runs that script), PlaySign.svelte (a way to play on truco's home, with BigChoice's props), labels.ts (LABELS: the label printed on each game's matchbox, its lib/<id>/label.ts), press.ts (what they are drawn with: an SVG string on a 300×200 plate in eight inks, each shape's colour printed a little off its outline), Matchbox.svelte (sleeve, striker, and the tray with a match per player; no box moves when it is pointed at), painted.ts (PAINTED: the games with a painted picture in static/hub/: a `label` goes on the drawn box, a `book` is a whole matchbook; each lib/<id>/painted.json) + Matchbook.svelte (the book, with the matches standing behind), matches.ts (`spell`: a text laid out with matches;
  its letters are only the ones the titles use, `canSpell`) + MatchLettering.svelte (the title;
  its matches light one after another at night)
- `frontend/src/lib/look/`: table.css (`--table-*` and `--panel-*`: what every table is made of, with the classic values), themes.css (the themes, and under `data-dressed` what all of them share;
  themes.test.ts: none leaves a variable out, and the writing reads), look.svelte.ts (lookAt: the look a page has; CARD_GAMES, arcadeGame: where arcade applies;
  nameTable: a table's page says its game), arcade.css (all of arcade's styling, under `:root[data-look="arcade"]`;
  arcade.test.ts fails when a class it names is gone), paint.ts + Paint.svelte (the moving background: a tiny WebGL canvas at 12 frames a second, still with reduced motion, a gradient without WebGL;
  a card game's three colours are the `paint` of its entry, lib/<id>/entry.ts)
- `frontend/src/lib/theme.svelte.ts`: day and night: `theme` (choice auto / day / night, `night`), setTheme, toggleTheme, watchTheme (the layout calls it once);
  kept in localStorage `theme`; app.html applies the same rule before the first paint (theme.test.ts runs that script too).
  The colours are in src/night.css; inner pages take `.theme-table`'s palette by night (+layout.svelte)
