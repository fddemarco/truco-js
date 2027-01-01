# The next four games: review and plan

The plan to bring **¿Dónde está la bolita?, generala, escoba de 15 and chinchón** up to truco's standard ([table-design.md](table-design.md)).
Nothing of it is built yet. Story mode is out of scope for all four, and Modo Fiesta and the MVP's scene stay behind their flags.
Delete each phase from here when its pull requests are merged: what it decided belongs in `table-design.md` and `ui-decisions/`.

Reviewed on 2027-01-01 by reading the code, and by playing in a browser at 1366×768, 390×844 and 360×640.

## The verdict

- **Bolita and generala are close.** Their tables are right; what is around them (end, keys, speed, achievements) is missing.
- **Escoba and chinchón need a new table.** Theirs is a page that grows and shrinks, not a table with layers.
- **Most of the gap is in the shared kit,** not in the games. Fix it there once and the other games get it too.

How far each is from truco (✓ there, ~ in part, ✗ missing):

| | Bolita | Generala | Escoba | Chinchón |
| --- | --- | --- | --- | --- |
| Table and layers | ✓ | ✓ | ✗ | ✗ |
| Controls | ~ | ~ | ✗ | ~ |
| Menu | ~ | ~ | ~ | ✗ unreadable |
| Animations | ✓ | ~ | ✗ | ✗ |
| Animation speed setting | ✗ | ~ | ✗ | ✗ |
| Music | ~ | ✓ | ✓ | ✓ |
| Sound effects | ~ | ~ | ✗ | ✗ |
| End summary | ✗ | ~ | ~ | ✗ |
| Achievements | ✗ | ✗ | ✗ | ✗ |
| Words for great moves | ✗ | ✓ | ✗ | ✗ |

## What is wrong

### In all four (the kit)

- **Menu:** the ☰ and full screen buttons are 32×32 px. On a computer, truco's menu opens on hover and this one only by click.
- **Speed:** only truco marks its times as `paced`, so the player's animation speed does nothing in escoba, chinchón and bolita, and in generala it only changes the tosses. The setting is shown in all four.
- **Keys:** the list of keys and its changes are only truco's. Generala and bolita have keys that the table never shows; escoba and chinchón have none.
- **Sounds:** there are two effects, `card` and `shuffle`, and the knocks of the 3D tables. Nothing says an escoba, a cut, a win or a loss.
- **End:** only truco says if you won or lost, with its veil, medallions and tabs. Each of the others has its own small panel.
- **Achievements:** only truco has them. `awardFor` takes a `TableView`, so one-player games can't have them at all.
- **Home:** truco's is the painted table; the others have the older panel over the wallpaper. Generala has no painted box.

### Bolita

- Losing opens a small panel with what was found and the record: no sense of how good it was, nor what stopped you.
- "Opciones" takes one of the three places of the play dock, beside buttons used every round.
- Its speed is the game's difficulty, so the animation speed shouldn't be offered here.
- Its default playlist (jazz) has only one of its own three songs.

### Generala

- **With six players on a phone, the scores overlap:** each face covers the last digit of the score before it.
- The bots' thinking, looking and writing don't follow the player's speed. Six players' turns are long, so it matters most here.
- The end is the winner's name and the whole planilla: good to check, but it says nothing of your game.

### Escoba

- **The felt moves while you play.** Its height goes from 300 to 460 px on a computer, and from 164 to 328 on a 360×640 phone, as the "…", the options and the hands come and go.
- **You read instead of touching.** You pick a card and then a text button ("Llevarse 1 de copas + 10 de espadas…"). The cards on the table can't be tapped, and nothing can be dragged.
- **Cards don't travel:** they appear and disappear, so what a rival took has to be read in a line of text.
- Its main buttons are indigo, which the guide forbids inside a game, and cards get gold rings, which truco dropped.
- The flash of an escoba ignores the reduced motion setting.
- The last hand's count is also the end of the game.

### Chinchón

- **The menu on a computer can't be read:** pale text on a cream panel, and "Salir de la partida" almost vanishes.
  `.theme-table` turns `slate-900` into a light colour and `TableMenu` uses it as its background.
  Putting `theme-table` on escoba to fix its buttons would break its menu in the same way: fix the menu first.
- **The felt moves here too:** from 296 to 428 px on a computer, and from 230 to 302 on a 360×640 phone.
- The buttons that sort the hand are 24 px high, and cards are 36 px wide at 360 px.
- **The end forgets people:** it shows the last cut, so in a game of four it listed two players. Who was out before, you included, isn't there.
- Tapping a card twice throws it, unless it can cut: the same gesture does two things.
- The draw and the throw don't travel. Gold, sky and emerald rings all mean something different.

**Worth keeping:** chinchón's Tirar and Cortar, which never move; generala's two taps to write a box; bolita's replay in glass; escoba's count as a table; the music of all four.

## The plan

Each line is one pull request, with its tests. The order is the one of the games in line, which is also from the least to the most work.

### Phase 0: what is broken today

1. **The kit's menu:** colours from `look/table.css`, 44 px buttons, hover on a computer. Test it inside and outside `.theme-table`.
2. **Small fixes:** generala's scores for six (in two rows of three), escoba's theme and reduced motion, chinchón's sort buttons at 44 px.

### Phase 1: the shared kit

1. **Speed:** `timesOf` applies the player's speed to `paced` times, and `TableShell` sets `--pace`. Mark the times of generala, escoba and chinchón. The server's own waits must allow for the slowest speed. A game can say that the setting isn't for it (bolita).
2. **The end screen:** take `EndScreen` out of truco's `GameOver` (result, veil, tiles, tabs, Nueva partida and Juegos), and let each game give its own in `<game>/summary.ts`. Truco moves to it first, looking the same: its tests are the net.
3. **Keys:** each game's `keys.ts` lists its commands. The settings, the hints on the buttons and Tab read from there.
4. **Achievements for any game:** split `awardFor` into reading a finished view and counting deeds, so that a one-player game can call the second. Its page becomes one shared route.
5. **Sounds:** `capture`, `sweep`, `knock`, `cut`, `win` and `lose` in `tools/sounds/effects.py`, and `Sfx` opened to them. Short, and under the music.
6. **`CardTable`:** truco's layers for the card games (board, controls, takeovers), with seats with faces, a felt of fixed size, a hand that plays by tap or drag, a fixed row of actions, one prompt, and cards that fly between places.
   Build it beside `GameTable` and share only the CSS of the layers and the flight. Don't rewrite truco's table: its story and its señas lean on it, and it gains nothing.
   This one needs an ADR.
7. **Homes:** `GameHome` on the painted table, with each game's box.

### Phase 2: bolita

1. **Table:** "Opciones" goes to the menu, its key hints show, and the speed setting goes.
2. **End:** the shared screen, with found, best run, vasos and speed reached, and how far the record was. "Ver la última en vidrio" stays. The best run has to be saved with the game.
3. **Achievements.**

### Phase 3: generala

1. **End:** won or lost, your place, tiles (best box, generalas, servidas, tachadas), and the planilla in its own tab. All of it is in the view already.
2. **Key hints, achievements,** and its painted box for the hub.

### Phase 4: escoba

1. **The table on `CardTable`:** tap the cards of the table to lift them, then the card of your hand that takes them. The sum shows as you go, and it is only playable at 15.
   Tapping a hand card with a single possible capture lifts it for you, and a second tap takes it. Dragging a card onto the felt leaves it, if it can't take.
2. **Movement:** the card goes to the table, touches what it takes, and they go together to who took them. An escoba sweeps the felt, and the pile keeps a card across, as at a real table.
3. **The count, apart from the end:** between hands the table is counted row by row, at the player's speed. The end is the shared screen.
4. **Backend:** each player's numbers over the game (escobas, sietes de oro, cards, setentas), kept in the session and not in the engine, so the TypeScript sims don't change. Saved games must still load.
5. **Words and achievements.**

### Phase 5: chinchón, and conga with it

1. **The table on `CardTable`:** drag or tap to draw, throw and reorder. Tapping only ever chooses, Tirar throws, and Cortar takes two taps because it can't be undone.
   At 360 px the seven or eight cards overlap as a fan, so each shows enough to be touched.
2. **Movement:** the draw comes from its pile, the throw goes to the pozo, and a cut lays the juegos down one player at a time.
3. **The hand's result, apart from the end:** every player is in both, those who are out too.
4. **Backend:** each player's numbers (cuts, menos diez, chinchones, best hand, reenganches), as in escoba.
5. **Words and achievements.** Conga's tests pass in every step, and it gets the table without more work.

### Phase 6: the release

1. **Music:** bolita's other two songs in the playlist it plays, or a third jazz one. Two more songs for each game can come after the release.
2. **`published.json`:** bolita and generala aren't in the app's list, not even announced. Announce both now, and open each game when its phase is done: no need to wait for the four.

## The achievements

Three that grow and two hazañas for each game. The numbers are a start, to be set with simulated games.

- **Bolita:** bolitas found (25, 100, 500); best run without a mistake (5, 10, 20); games played (5, 25, 100).
  Hazañas: ten found with seven vasos at Relámpago; twenty without a mistake.
- **Generala:** games won (5, 25, 100); generalas written (1, 10, 50); best score (150, 200, 250).
  Hazañas: a generala servida; a doble generala.
- **Escoba:** games won (5, 25, 100); escobas (10, 100, 500); sietes de oro (10, 50, 200).
  Hazañas: four escobas in one hand; all the points of a hand.
- **Chinchón:** games won (5, 25, 100); cuts (10, 50, 250); hands of menos diez (5, 25, 100).
  Hazañas: a chinchón; a game won after reengancharse.

What they cost:

- **Fósforos:** at today's prizes (20, 40 and 80, and 300 for a hazaña) each game pays 1,020, and the four 4,080. Truco's pay 23,050.
- **Google Play:** truco uses 1,560 of the 2,000 points that all the games share. With 5 points a level and 10 a hazaña, the four take 260 and leave 180 for the rest.
- An `id` is for good, so none is published before its numbers are set.

## Decisions to make

1. **Do the new achievements pay fósforos?** Recommended: yes, as above. They add 18% to what achievements pay.
2. **Do they open one by one, or the four together?** Recommended: one by one, bolita first.
3. **Do the hints (`assisted`) stay as an option of the table?** Recommended: yes, and off at the start. With the lifted cards, escoba needs them less.

## When a game is done

- Nothing on the felt moves or changes size in a whole game, at 1366×768, 390×844 and 360×640, with the fewest and the most players. Measure it in the browser.
- Everything that is touched is 44 px, or 40 where eight cards have to fit.
- It can be played whole by touch, by mouse and by keys, and the keys show.
- At the slowest and the fastest speed nothing is cut short, and with reduced motion nothing flies.
- The end says if you won, what you did and what comes next, with every player in it.
- Every sound and every animation of an event is one that truco has, or has its reason in `ui-decisions/`.

## Not checked

- Escoba and chinchón with three or four players on a phone, in the middle of a game: only their ends were seen.
- Generala's end was read in the code, not seen: its last turns replayed too slowly in the test browser.
- The music was read, not listened to, and no real phone was used.
