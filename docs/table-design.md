# Table design guide

The look and feel of the game table, written as guardrails: the rules a UI change must keep,
why each rule exists, and the research and decisions behind them. Read it before you change
a table, the setup pages or any in-game dialog. It is written about truco's table
(`frontend/src/lib/components/GameTable.svelte`), and every other game follows the same rules
through the shared table kit (`frontend/src/lib/table/`).

When a change breaks a rule here on purpose, change the rule in this file in the same pull
request and add a file to the UI decision log ([ui-decisions/](ui-decisions/README.md)).

## Principles

1. **The table is the game.** The board (felt, players, played cards) gets the most room in
   every window. Controls float over it. They never take space away from it.
2. **Nothing moves under your hand.** Every control has a fixed place. When it can't be
   used, it greys out and stays where it is. It never disappears and never shifts other
   controls.
3. **No move looks recommended.** Every call has the same visual weight. Colour says which
   family a move belongs to, never whether it is a good idea.
4. **One rule on every device.** A card, a call or a signal works the same way by mouse,
   finger or key. Phones and computers get different layouts, not different rules.
5. **Learn the keys, then hide them.** Key hints help you learn. Tab hides them, along with
   everything that is only there to teach the keys.
6. **Game terms stay in Spanish.** Hand, envido, truco, quiero, signals, pica-pica... stay in
   Spanish in every language, in buttons and help text too.
7. **A wide window shows a room, not more felt.** The felt is as big as what is on it.
   Whatever room is left over is scenery (a floor that fades into a void), never empty
   green. See [Scenery](#scenery).

## Layers

The table is a stack of layers. Each layer is positioned over the whole scene
(`position: absolute; inset: 0`) and has its own z-index. A layer never makes room for the
one above it.

| Layer                   | What is in it                                                                                                                                                                                 | z-index                           |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| Board (`.layer-board`)  | the floor, the felt, the seats, the played cards and the deck, cards in flight, banners and the deal countdown                                                                                | `--z-board` (0)                   |
| Controls (`.layer-hud`) | desktop: the rail (☰, scoreboard, prompt) and the dock (TableInputs, the signals bar, the hand, the action panel). Phone: the top bar, the hand strip, the dock, the signals bubble, voice and camera | `--z-hud` (10)                    |
| Panels                  | the menus, the phone's sheet and their backdrop (inside the controls layer, above its other parts)                                                                                            | higher, inside the controls layer |
| Takeovers               | EndScreen, MatchEnded (a game that ended early), the phone's turn-upright notice; the settings and how to play (`PanelDialog`; fixed, above the scene)    | 50 and up                         |
| Unlocked achievements   | a notice at the top of the window, over any page, that leaves by itself (`Unlocked.svelte`, in the root layout)                                                                               | 68                                |

Rules:

- **The floor and the felt are both board.** The floor, the felt and everything on them
  are in the board layer; the controls float over them and never take room from the felt.
  What goes on the floor and what goes on the felt is in [Scenery](#scenery).
- **The play area fills the room, and everything in it grows with it.** On a computer the
  players and their cards sit in one play area that takes the room the controls leave, in
  sane proportions (no wider than 1.8 times its height, no workshop than its width over 1.2),
  less the 1.5rem a side the camera pans.
  The avatars, hand backs, the deck and the played cards are sized from it (container
  units, `cqh`; `playedCardSize`), so a big window gets a big table. The
  rule is the same for every format: 1 v 1 and 2 v 2 get narrower columns inside it
  (`--side`), not a size of their own.
- **The board keeps its players and cards clear of the controls,** using the controls'
  measured size: `--hud-left` and `--hud-bottom` on a computer, `--hud-top` and
  `--hud-bottom` on a phone. Use these variables. Don't add a grid row or column for a
  control, and don't hard-code an offset.
- **The controls layer lets the pointer through** (`pointer-events: none`). Only the parts
  you can click or hover catch it (`.hit`). A new control inside the layer needs `.hit`.
- **A new element goes into one of these layers.** Don't use a z-index between layers to
  win a stacking fight. If an element needs a new layer, add it to the table above.

## Scenery

What the board looks like around the game. The rules, by device:

| Device   | Felt                                                                                                                                               | Around it                                                                              |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Computer | a table, bounded to the play area: the players across, the played cards and the viewer's side, with a short rim (2rem across, 0.75rem up and down) | the floor: dark walnut boards that fade into a void (near black) at the window's edges |
| Phone    | fills the screen, under the bars and the dock too                                                                                                  | nothing: a phone's screen is about as wide as the table, so a floor only wastes room   |

Rules:

- **The felt holds the game, and only the game.** Players, their hand backs, the played
  cards, the deck and cards in flight go on the felt. The viewer's hand, the controls, the
  rail and the dock sit on the floor (computer) or float over the felt's edge (phone).
- **The felt's size comes from the players, never from the window.** It wraps the play area
  (`.camera`), which grows with the window in the proportions under
  [Layers](#layers). Fewer players along a side make it narrower (`--side` by `data-cols`:
  0% at 3 v 3, 8% at 2 v 2, 22% at 1 v 1), so a 1 v 1 on a wide screen is a small table on
  a big floor, not a stretched felt.
- **The floor is one layered background on `.scene.desk`,** from the top: a radial void
  (`ellipse 75% 70% at 50% 42%`, clear to 30%, `rgb(6 3 1 / 0.92)` at the edge), a 50%
  darkening, the wood pattern (`/ui/wood-grain.webp`, 34rem tiles, the grain of the menus'
  `.table-panel`: ring stripes bent by noise, painted once by `pnpm gen-cards`), and
  `#2a1d14` under it all. It is pure CSS, and static: no animation, no blur, no parallax, so it
  costs nothing per frame.
- **Textures are static images at a fixed size.** A texture (wood, smoke) is a seamless
  image from `pnpm gen-cards`, laid in `rem` from a fixed corner: never `cover` or `%` on a
  box that grows with its content, never a noise filter (`feTurbulence`) in a page. Where
  what is over it changes, it is a layer of its own (`.table-panel::before`), so a click
  doesn't repaint it. `.table-panel` clips what hangs outside it (its rounded corners).
  The CSS only names images that exist. `src/lib/textures.test.ts` checks these.
- **The floor stays dark and quiet.** The void keeps the eye on the felt: the brightest
  thing on screen is the table, never the scenery. Don't add props, logos, light sources or
  texture to the floor that compete with the cards. Any new scenery (walls, a lamp, a room)
  goes on `.scene.desk` under the void, in the board layer, and must pass the same test.
- **The one exception is the mascots' visits** (every game, on a computer, `lib/mascots/`): Nocturna,
  the black cat, by night, and Popcorn, the small white dog, by day.
  - One comes 12 to 30 seconds after the table opens, so every game has a visit, and again every
    4 to 7 minutes. Never both at once: when the time of day changes, one leaves and then the
    other comes.
  - They have the biggest free place at the window's left edge, and the lowest (`laneOf`): never
    the board, a hand, a control or a word. In truco they reach at most a little past the
    scoreboard. With less room they get smaller, and if a control appears where they are, they
    move.
  - What is drawn without being an image, a control or a text (a felt, a rack) says it is there
    with `data-solid`. A 3D table gives them only the floor beside its dock.
  - They can be tapped, and nothing else on the floor can. A tap never takes the focus from the
    table's keys, and a tap or a visit never says anything about the game.
  - What they bring (the matchbox of the game being played, a toy, a fishbone, popcorn) stays on
    the floor until the game ends.
  - With reduced motion they are there without walking. Under 1200×600 and on a phone there are
    none.
- **Controls on the floor read on dark wood.** A control that sits off the felt uses
  `.table-panel` / `.table-glass` or its own dark backing; don't rely on the felt's green
  behind it.

## Layout

- **Nothing grows past the window.** No page scrolls as a whole, and nothing scrolls
  sideways. A part that can outgrow its place scrolls up and down inside itself (`min-h-0`,
  `overflow-y-auto`), like the rail's scoreboard.
- **A panel takes its place's width, and what hangs from a button stays in the window.**
  A part of the rail is `w-full`, never a width of its own (the rail's changes with the
  window), and it is checked with everything it can hold. A panel that hangs from a control that can
  sit near an edge moves in when it would leave the window. A part that
  scrolls centres its content with `justify-center-safe`: a plain centre cuts off its top.
- **The scoreboard takes the floor beside the felt.** It is as wide as the floor there lets it
  (`--floor-left`, worked out from the play area), up to about a third of the window's height,
  and everything in it grows with it (`--score-unit`). It never makes the felt smaller: the
  rail keeps its width, and the scoreboard goes past it over the floor.
- **Clip, don't hide.** The scene uses `overflow: clip`, not `hidden`: a hidden overflow can
  still be scrolled by focus or `scrollIntoView`, which slid the whole table sideways.
- **Size from the room there is.** Use `clamp()` over `dvh` and `dvw`, grid
  `minmax(0, 1fr)` or a parent's `%`, never fixed pixels. The table's sizes live as CSS
  variables in `.scene.desk` and `.scene.phone` (`--seat-*`, `--hand`, `--back-*`,
  `--deck`), and `data-cols` narrows the felt when fewer players sit at a side.
- **Spectators take no room.** A spectator has no hand and no moves, so the table keeps no
  room for them; the server sends them no card information (no hand, no tally, no signals).
- **One layout per device.** A phone (`MOBILE_QUERY`) gets the vertical touch table, and a
  computer gets the wide one. There is no second layout for a state.
- **Parts stay in the page.** A state (open, answering, spectator) switches a part off with
  `off()` from `$lib/view` (invisible, inert, keeps its room) or with a class. Never add or
  remove a part on demand. Only the dialogs (`PanelDialog`) and GameOver mount when they open.
- **Played cards follow the felt's room.** `playedCardSize` gives them most of what fits in
  every format (83% on a computer, up to 10.1rem wide; 71% on a phone, up to 4.05rem), times the player's card
  size (Settings > Look: 100% is the biggest, down to 50%). The rest is margin, the same
  over, between and under the two stacks. When two stacks don't fit one above the other with
  that air, they move apart sideways. No stack covers another or the deck.
- **The faces stay small.** They and the hand share the height with the played cards. Before
  you make one of them bigger, check what it costs the cards in 3 v 3 on a phone, the
  tightest table.
- **On a phone nothing sits between a face and the played cards.** The rivals' hands aren't
  drawn (the cards played say how many are left), and the deck is beside the dealer's face,
  toward the middle. On a computer a hand sits by its face and the deck on the felt.
- **The solitaire's cards are the plain cards.** Nothing is drawn over them, covered or not: no
  band, bigger number or mark. To make them easier to read, make them bigger. On a phone held
  upright the seven columns lie on their side, one under another and growing to the right, with
  the deck, the pile and the piles down the right edge, so the cards fill the table and a covered
  one shows its printed number. A long column draws its cards closer together; it never goes past
  the felt or scrolls.
- **Cards stay on the felt,** at least 5px inside its rim, at rest and when a stack spreads
  out to be read (`.felt-room`, `spreadNudge`). The viewer's hand is the exception on a
  computer: it sits on the floor.
- **The camera turns only a notch:** 1.5° per column toward the player across in focus, and
  it pans only within the felt's edge. Everything on the table lies flat in the camera's one
  plane (no `preserve-3d`), so every card can be hovered.

## 3D tables

The games of dice, cups, tokens and ships are drawn in 3D (`frontend/src/lib/stage/`, [ADR 0016](adr/0016-3d-tables-with-threejs.md)). Card, tile and word games stay flat: their faces have to be read. What is on a 3D board is told apart by its shape or its colour. The stage fills the board layer, and the controls float over it as at any table. Its own rules:

- **The camera moves between moments, never during one.** Low and wide to open, steep enough to play that nothing hides anything (about 55°), close for a result. A move takes 0.5 to 1.6 s. While something has to be followed, the camera and the player's look stay still.
- **The shot fits the room the controls leave.** A scene says what must be in sight (`Shot`), and the stage finds the distance for each window. Never place the camera by hand.
- **One lamp.** Warm, from behind and above; a dim fill from the player's side; a cool rim. The felt and what is on it are the brightest things in the picture. The light is faked, as in the games of the nineties ([ADR](adr/2027-01-01-the-light-of-the-3d-tables-is-faked.md)).
- **Everything stands on something.** A thing on the table has a painted shadow under it (`contact`, or `stands` for a slab), longer on the side away from the lamp, which fades as the thing goes up. Nothing casts a real one.
- **Nothing jumps.** A thing moves only from where it is, from one round to the next too. If the game has to go back, it rewinds.
- **Scenery is allowed here, off the felt.** It stands beside the game or behind it, it never moves by itself, and a tap may make it do something small. It can't touch the game, cover it or say anything about it. Two or three things at most in a tall window. What a tap makes them do happens in sight: a nut or the glass comes to the middle of the picture, where the player's mouth is, and the siphon stands where its jet can be seen.
- **Party mode is the one thing that falls on the felt.** In the cup game a surprise is part of the round, given by the rules, not scenery: it happens while the cups stand still, covers none of them once it is over, and says its name at the top.
- **Nothing is drawn while nothing moves,** and a slow device gets fewer pixels before it gets fewer frames.
- **Reduced motion** cuts camera moves and flourishes. A movement that is the game (a shuffle) stays.
- **The picture never tells the result late or early.** Dice land on the server's numbers ([ADR 0017](adr/0017-dice-results-from-the-server.md)), and until they lie still no word, number or sheet on the page gives them away.
- **What can't be undone takes two taps.** A box of generala's sheet is chosen first and written with a button that says what it is worth, or that it will be crossed out. What can be undone (setting a die aside) takes one, on the thing itself. A shot of naval battle is aimed with a tap and fired with the button, or with a second tap on the same cell.
- **What can be moved is dragged by itself.** A drag that starts on a movable thing (a ship being placed) carries it and the camera stays still; anywhere else it turns the head. The place it would take is lit while it is held, in red when it can't stay, and letting go there takes it to the nearest place it can.
- **A thing on a grid stays low.** Seen from a little to the side, a tall one seems to lie on the next cell. Keep the camera steep (about 75°) and squash what stands on a cell.
- **There is always a flat table** with the same rules, for a browser without WebGL, and everything can be played from the keyboard.

## Looks

The look is chosen in Settings > Look or at any table: classic (wood and felt, the default, everything else in this guide), a theme (every game) or arcade (the card games only). A look changes how things look, never where they are or what they do.

### Themes

Tavern (a checked tablecloth, wine and brass), Pitch (mown grass with its lines, night-blue stands), Chalkboard (a blackboard in its wooden frame, white and yellow chalk) and Neon (dark violet with lit lines).

- **A theme is only values.** Everything a table is made of (floor, felt, rim, panels, plates, buttons, ink) is a variable with its classic value in `frontend/src/lib/look/table.css`, and a theme gives each of them another one (`themes.css`). It has no rule of its own, and names no game or component (`themes.test.ts`). If a theme needs something the variables can't say, add the variable for all of them.
- **Never write a table's colour by hand.** Wood, felt, brass or cream in a game's own style is a `var(--table-...)`; a new table that uses the shared classes (`.table-panel`, `.felt-inset`, `.theme-table`) and variables has every theme from its first day.
- **What the game is played with doesn't change:** cards, tiles, dice, boards and racks are the same in every theme, and so are the 3D scenes. The panels and buttons over a 3D scene do change.
- **The colours keep their meaning.** Teams, envido, quiero and no quiero are the same in all of them. Truco's amber is the theme's accent, so an accent is always a yellow or a gold: never blue, violet, green or red.
- **Patterns stay behind the cards:** big, faint, still, and at a fixed size. Writing has 4.5 to 1 over the felt, the panels and the main button.
- **The same at any hour.** Day and night changes only the classic look, the hub and the settings.

### Arcade

Moving paint, slate panels, chunky buttons, sturdy lettering.

- **All of it is in one stylesheet** (`frontend/src/lib/look/arcade.css`), under `:root[data-look="arcade"]`. A component never asks which look is on.
- **It dresses the card games only:** their homes, setup, lessons, rules, rooms and tables. The other games stay classic under it. Each has its own three-colour paint, dark enough for white text on all of it (`paint.test.ts`).
- **The paint moves, on purpose.** It breaks the rule that the floor is static and quiet, because a living table is what this look is for. In exchange it is slow, in large pixels and few flat tones, darker where the cards go, drawn small at 12 frames a second, stopped while the page is hidden, and still with reduced motion.
- **A card's picture moves, its button doesn't.** Cards in the hand float, wobble under the pointer and land with a bounce, inside a button that stays where it is.
- **The colours keep their meaning:** teams, envido, truco, quiero and no quiero are the same families as below, as flat inks. Long reading (the rulebooks) keeps a plain letter.
- **Its letter is read at a glance.** Rubik: sturdy, with soft corners, and every number clear when small. No pixel fonts: the first one (Jersey 10) was hard to read.

### Lessons

- **A lesson is a blackboard in every look,** and so is the machete: writing and formulas read better on a plain dark board than on wood grain.
- **The board is the theme Chalkboard on that panel only** (`data-look="chalkboard"`), never a second set of colours. What goes in a lesson takes its colours from the variables, like a table.
- The learning path and the rest of the page keep the player's look.

## Day and night

Night follows the device until the player chooses in Settings > Look; the choice is kept in the browser. No header has a button for it, nor for the language, which follows the device too until it is chosen in the settings.

- **Night is the bar with its lights off,** not a grey page: the dark walnut and amber of `.theme-table`, over the same painted pattern almost out of sight.
- **Tables don't change.** They are dark at any hour, and so are the themes and the arcade look.
- **A new page** outside the tables uses the shared classes and the slate and indigo scales, which night already remaps. A colour written by hand needs its night beside it.

## The hub

- **Every game is matches,** since truco is scored with them: truco's is a painted matchbook, the others matchboxes with a painted label (`static/hub/`, prompts in `docs/art-prompts.md` Part 5), or until it is painted a drawn one, in eight inks. Don't put a game there with a stock card fan or an icon.
- **The title is the app's name,** Ignitro, in matches (`APP_NAME`, `lib/app.ts`), and the logo is the same matches made small. Truco names only the game: it goes first among the card games, in its matchbook, not beside the title.
- **The matches in sight are the players it takes at most,** in the box's tray or standing behind the matchbook's cover, and the caption says it in words.
- **What is written on the table stands out from it.** By day the wood is pale, so the title's matches and the text are dark; by night the wood is near-black and both are pale: at least 4.5 to 1, over the sun's stripes and the grain too. Pale matches on the pale wood were lost, and a painted teal table (tried in #119) lost the bar. A name on a label has an ink line around it.
- **The table is there before the app.** The wood is the page's own background (`lib/hub/bar-table.css`, `data-floor` on `<html>`), set by `app.html` before the first paint, so a page that is still loading never shows the other pages' paper. The installed app's splash (`background_color` in the manifest) is the colour of the same wood.
- **What is behind the page stays put.** Wood, sun and paper are one layer (`body::before` in `app.css`), as tall as the window ever gets and laid from the top by `rem` and `vw`: a phone's bars hide after a scroll, and anything sized or centred by the window's height jumps when they do. `src/lib/textures.test.ts` checks it.
- **By night the title is the lamp:** its matches light up and the wood gets darker away from them. The boxes don't: every game is as bright as truco, or the far ones look switched off.
- **Nocturna is there by night,** on a wide window (1200px), in the middle of the room beside the title. She has nothing with her: her matchbox is for the tables. By day there is nobody.
- **In the app for phones a pet lives there,** under the title: one by day and one by night, chosen in the shop. Nocturna covers the day too until the player has a pet of the day. It has the run of the table (`lib/mascots/home.ts`): it hides in the games' boxes, gets up on them, plays, and goes back to its place.
  - It walks over anything, but it stops only where it covers nothing. The one exception is its eyes over a box's edge, where they cover the least.
  - It is always somewhere in sight: when the page is scrolled away from it, it turns up in a box that is.
  - Found with a tap, it hides in another box, and the third time it gives up. A tap on the bare table calls it. None of it ever pays, says anything about a game, or takes a tap meant for one: walking, it can't be tapped.
  - With reduced motion it stays in its place, and still answers.
  - **A pet is an animal,** with its own way of moving, a trick that only it does and at most one funny thing on. Nothing that players read pairs one with a character.
- **A game that isn't there yet is shut, dimmed and says Próximamente,** with its line of text still readable.
- **The app's icon is its name in lit matches, with Nocturna's green eyes in the dark behind** (`appIcon` in `scripts/generate-cards.mjs`): the browser's tab, the phone's home screen and the installed app.
- **A home scrolls the whole window.** On the hub the header is only its buttons (the matchsticks or the profile, and the settings), which stay in place while the table scrolls under them. Never an empty strip of table: it cut the boxes in mid-air.
- **The bar talks.** Titles and the lines under them are said by someone at the table, about that game: its bluff, its bad luck, its arguments. A line that would fit any other games site ("choose a game", "fun for everyone") is rewritten. Buttons, settings and rules stay plain, so what a thing does is never a riddle.
- **Truco's home is the same table,** with its matchbook just picked up as the only title: matches spell the app's name, on the hub and small in the logo, and nothing else. Its matches are the only ones there: the two ways to play are plain signs in its yellow and ink, and learning and the rulebook are the four (the worst card) and the ancho of swords (the one that ends arguments). No panels or lists of icons.
- **Nothing moves by itself** but the title's flames, a few drawings a second and still with reduced motion.
- **No game's box moves,** by itself or when it is pointed at: only the drawn ones could, so some games looked alive and the painted ones dead. A box is a still picture for every game or for none. The one exception is a pet getting in or out, which shakes its box for half a second.

## Colour

| Use            | Colours                                                                                                              | Never                                     |
| -------------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Teams          | indigo (team 0), rose (team 1): seat rings, score dots, round pips                                                   | on moves or anything else                 |
| Envido family  | sky                                                                                                                  |                                           |
| Truco ladder   | amber                                                                                                                |                                           |
| Quiero         | violet                                                                                                               | green ("go")                              |
| No quiero      | teal                                                                                                                 | red ("stop")                              |
| The deck       | slate, as an icon                                                                                                    | a darker "give up" shade                  |
| Hand kind icon | Full table (arrows going round) neutral, Pica-pica (two arrows meeting) amber, so a duel stands out; the name on hover |                                           |
| Floor          | dark walnut (`wood-grain.webp`, darkened by half) fading to near black (`rgb(6 3 1)`) at the edges                   | green, or anything brighter than the felt |
| Prompt         | emerald (your move), amber (answer), slate (wait), indigo (result)                                                   |                                           |
| Round results  | win blue check, loss red cross, tie grey equals (tutorial)                                                         |                                           |

Every move button has the same weight: a 500→600 gradient, an 800 edge and white text. Amber
gets its own darkest text, at the same contrast. A disabled move loses its colour (greyscale,
dimmed) but keeps its shape and label.

Screens that belong with the game (setup, in-game dialogs, the key map) use `.theme-table`
(dark wood and amber) with `.table-panel` or `.table-glass`. Inside it, don't rely on indigo
for team colours. Don't blur anything over the live table: a `backdrop-blur` over the
animated felt held the page at about 15 fps.

## Controls

### Calls: the action panel

Laid out like a poker client's action panel (`ActionPanel`, slots from `panelSlots`), at
the bottom right on a computer and along the bottom on a phone:

| Row                        | Slots                                                                                                                                                                                             |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Envido (the bet sizes)     | Envido · Real envido · Falta envido (the all-in)                                                                                                                                                  |
| Envido, during a flor      | Flor · Contraflor · Contraflor al resto, with the envido's keys: a flor closes the envido, so the two are never both possible                                                                     |
| Main (fold / call / raise) | No quiero, Son buenas or the deck · Quiero, Accept apology or your tally · Truco, then Retruco / Vale cuatro                                                                                      |
| Extras                     | the deck when No quiero has its slot, other numbers to declare; in interactive mode, the arrow, Claim and Challenge. The row stays even when empty |

- **A slot never moves and never disappears.** With nothing legal, it shows the move it
  usually holds (the deck, Quiero, the next truco level), greyed out and disabled, with no
  key badge. Invisible slots looked like a bug.
- **The rarer moves are behind an arrow** (interactive mode only): showing the cards, cover, the
  team's deck, a pardon, truco levels past the next one (12.3). It opens them in a layer on top of
  the cards, with the style and size of the other buttons, so nothing under it moves. A move, a
  touch outside or Escape closes it. Claim and Challenge stay out of it: their time passes.
- **Moves act at once:** a click, a tap or their key. There is no hold to confirm and no
  confirmation dialog. Only giving the game up (Rendirse) and, for the host, ending it ask
  first: they end it for everyone.
- **Folding is an icon** (a card going onto the deck, plus people for the whole team),
  with its name as its label and tooltip.

### Cards

- **One hand component** (`MyHand`) on both layouts. A click or a tap plays a card, and so
  does dragging it up onto the felt.
- **Playing the whole team, the hand is yours to choose.** Whoever plays for their partners too
  (Customize > Play the whole team) goes round their hands with a small, dim arrow at
  each side of the cards. While the hand in front is the one that plays, it goes with the turn to
  the next of the team; whoever looks at another hand stays on it until its turn comes. A call
  to answer never changes the hand: the calls of whoever is due are sung and
  answered from any hand, in their name. In a
  pica-pica hand the cards are always those of whoever is in the duel, and the arrows are gone (their
  room stays). A deal is only ever seen from the hand it is for, never from one that is then
  changed. A hand is bright only
  while it is the one due to play and dark (`brightness-50`) otherwise, and an arrow turns amber
  while it leads to the one due. The arrows keep their place as the cards are played. There is no curtain between them, and no signals
  bar: they already see every hand. The table itself stays still for the whole game: the same
  places, no camera pan, no face growing across. Only the hand and the face that stands out change.
- **Everyone goes by their name,** the viewer too, never "Vos". Whoever plays the whole team
  gives all of it their name; where only names tell players apart, the face goes beside them.
- **In a pica-pica hand only the duel is lit.** Whoever isn't in it is grey at 40%, as after
  folding: face, name, card backs and played cards (`data-duel`). The duel's two are at full
  strength wherever the camera is, and nothing moves or changes size.
- **Cards carry no coloured outline.** Your hand is bright when you can play and dimmed when you
  can't, so "your turn" needs no words and the prompt hides on your move. The gold outline while
  dragging only says that letting go plays the card.
- **A face doesn't light up when its player moves.** The dots, the words over the face and the card
  flying from it already say who it was. Its one light is amber: the table is waiting for them
  ([why](ui-decisions/2026-12-29-a-face-does-not-light-up-on-a-move.md)).
- **The table doesn't say who is ahead.** No mark on the best card while a round is open: players
  read the cards. The card that won flashes once when the round closes.
- **The prompt is short and direct:** what happened and what you decide, in a few words
  ("Braggart: Envido. Do you accept?"), never instructions on which button to press: the buttons
  are right there.
- **A card keeps its key for the whole hand** (`keptSlots`). With S D F on cards 1 2 3,
  playing the second leaves S and F on the other two.

### Card games on the kit's table

Escoba, chinchón and conga are on `CardTable.svelte` ([why](adr/2027-01-01-a-card-table-of-the-kit.md)), and so is every card game that comes after them.

- **The rows depend only on the screen:** score, players, felt, one line of prompt, one row of actions, hand. What a game has to say goes in one of them, never in a new one.
- **A tap picks and a button plays.** A second tap plays only where the move is already whole (escoba). What can't be undone takes two taps on its button (Cut).
- **What can be touched is the card itself,** on the felt too, never its name on a button.
- **A card goes from where it was to where it is,** through what it takes. Nobody sees a card that only one player knows.
- **No hints outside the lessons** ([why](ui-decisions/2027-01-01-hints-are-for-the-lessons.md)).

### Signals

- **The one held input.** A signal starts once held 0.2 s (`SIGNAL_PRESS_MS`, the camera's too),
  lasts as long as it is held, and is sent on release. How long you hold it is the signal.
- **On a computer: an ability bar** (`SignalBar`), 2 × 4 slots in key order (1–4 on top, 5–8
  below), your own face making each signal. In strict mode only the turn's legal signals are
  enabled; the others are dimmed in place.
- **On a phone: a tray of faces** (`SignalTray`), the same eight in the same order with what each
  means, opened from a bubble with your winking face or from your face at the table. The bubble is on the
  middle left, across from the camera and the microphone, and is never greyed out.
  Every mode has it, the whole team too. It covers the hand and the
  buttons, never the players. A tap makes a signal of 0.8 s (`SIGNAL_TAP_MS`), holding makes it
  longer, and it closes once one is made.
  While it is open the cards can't be played, and the table stays covered for 0.4 s after it
  closes: the end of the same tap, or a second one, would fall on a card or a call.
- **In 1 v 1 a signal is only a face** (`onlyFaces`), on the phone and on the computer: made at any
  time and never sent. In the story mode the rivals' slip too ([its tells](story-mode.md#the-tells)).
- **The bar is part of the key hints.** Tab hides it with the keys. Keys 1–8 still make
  signals while it is hidden.
- **Signals are seen face to face:** only the player across in focus (14.4). The table shows
  who is looking at whom (the gaze marker).
- **The table starts out looking at your partner across,** so their signals are seen with nothing
  to tap.
- **A bot's signal waits for you to look** (`lib/signals/waiting.ts`), then lasts 1 s. The table
  never waits for it, no card or deal cuts it short, and nothing announces it.
  Up to three wait for their turn on a face.

### Keys

- **Preset "qwerty", by frequency and ergonomics:** the left hand on the keys and the right on
  the mouse. Cards S D F; Quiero E, No quiero W, Truco R; Envido T, Real G, Falta B; the
  deck Q, the team's deck Z; signals 1–8. Custom keys go over it, never two commands on one
  key.
- **Tab toggles the key hints** (the profile's `keyHints`, kept between games): the keys on
  cards and calls, and the signals bar. A touch screen shows no keys, and always the bar where it
  gets the wide table (a tablet). Hidden hints change nothing about what the keys do.
- **Turning to another player:** click them, or use the arrow keys. There are no turn
  buttons.

## Motion and timing

- The player sets three speeds in Settings > Game (`Timing`): the animations (a
  multiplier, 2× by default; CSS animations read it as `--pace`), how long a call stays
  said (`callMs`, 0.55 s by default: it scales each call's own time in `lib/truco/times.ts`), and the least time a signal seen stays up (`signalMs`, 0.1 s). New
  animations must follow `--pace`.
- Bots think 0.45–1.35 s before a move, and the table shows thinking dots meanwhile. Envido
  numbers come up 0.3 s apart (`numbers` in `lib/truco/times.ts`), the best so far in gold.
- After a great play a word bursts over the middle of the table (`lib/cheers/`): the only thing
  allowed to cover it, because it is rare, over in about four seconds and takes no clicks. Each
  game scores its moves and keeps it rare: about one play in ten at most. The player can
  switch the words off in the settings.
- When a game ends its MVP's scene takes the whole window before the results
  (`lib/victory/`): five seconds that a tap or a key skips, once, and with a switch in
  the settings. During the game nothing else may cover the table like that.
- Respect `prefers-reduced-motion`: animations shorten or stop, and nothing is lost.

## Screens and chrome

- **Where there is a shop, a bar at the bottom has the app's three places** (`TabBar.svelte`): Shop, Games and Vos, under the thumb and always in sight.
  They are icons alone, with their names for screen readers, and the shop is the golden one, with its icon in black.
  It is on the homes, the shop, the stickers and the settings, and never where the player is in the middle of something (setting up, a lesson, the story, a table).
  It is solid and a row of its own, so what scrolls goes behind it.
- **Matchsticks are drawn as three matches, one on fire,** always through `Matchsticks.svelte` or its picture, and never as a single match, which is a point of the tally ([why](ui-decisions/2026-12-29-matchsticks-are-three-matches-one-on-fire.md)).
- **What there is to spend is in the header,** top right, and opens the shop. It has no "+": matchsticks are earned, and can't be bought.
- **What is sold for money is offered in the shop, and in one window over the home,** which opens by itself once a week, from the small icon at the top left of the hub ([why](ui-decisions/2026-12-30-the-full-game-is-offered-as-the-app-opens.md)), and on a tap on something there are too few matchsticks for ([why](ui-decisions/2027-01-02-too-few-matchsticks-open-the-full-games-offer.md)). No other screen names it, nor says what the player could buy.
- **A button to buy with matchsticks has its price alone, with no "Comprar" and nothing under it:** with too few there is no line on what is missing nor on Ignitro full ([why](ui-decisions/2026-12-29-nothing-is-explained-under-a-price.md)), and a tap opens that offer, or the button is dimmed where it can't be offered (`lib/shop/short.ts`). The button that skips a wait in the story says what it does too ([why](ui-decisions/2026-12-30-a-wait-only-has-its-button.md)).
- **A red mark with a "!" on a button** (`Waiting.svelte`) says that something waits behind it: today, matchsticks to collect in a game's achievements ([why](ui-decisions/2027-01-02-achievements-to-collect-have-a-mark.md)). It goes when nothing waits, never by looking, and nothing sold has one.
- **Where there are accounts, signing in comes first,** on a page of its own before the username (`lib/account/SignIn.svelte`), and never over a game.
  Signing out is in the settings, and why the account couldn't pay is said under the button that was pressed ([why](ui-decisions/2026-12-28-everyone-signs-in-before-the-first-game.md)).
- **The settings are the last button of every header,** top right, never at the end of a page.
- **No full screen of the app's own on a computer.** The browser's F11 is the only one. On
  a phone, the installed app opens full screen from its icon and has no button for it. In a
  phone's browser there is one at the tables, where the room is needed (not on iPhones, which
  refuse it), and nowhere else.
- **The menu is top left on every device** (☰, a hamburger), with how to play, settings and
  leaving. It opens on hover on a computer and on a tap on a phone. Icons only, named on hover
  and for screen readers.
- **There is no record of the moves:** the table shows what matters while it matters.
- **Tooltips show at once and look the same everywhere.** Write a plain `title`: the app's one
  tooltip (`Tooltip.svelte`, in the layout) says it as soon as the pointer arrives, in the
  browser's place, which waits about half a second. An SVG's own `<title>` is the browser's
  too: put a `title` on an element around it. A tooltip drawn by hand (the end's medallions)
  has no fade and no delay. Nothing depends on one: fingers get none.
- **The settings are one menu, the same everywhere:** the page and every table's dialog show the
  same tabs in the same order (`lib/settings/`), each game only what it has.
  - The tabs are always in sight: a rail on the left on a computer, icons with their names across
    the top on a phone. Nothing is more than a tab and a scroll away.
  - The panel keeps its size from tab to tab, and only the open tab's content scrolls.
  - A change applies at once, with nothing to save, and shows or sounds where it can. A setting
    that was changed says so with its own Restablecer.
  - On or off is a `Switch`, a choice is a set of cards or buttons, an amount is a slider.
  - What only one game has is shown only from that game: over its table, and on the page when it
    is opened from that game's pages. Nothing says which game a setting is for.
  - A look is a picture and its name, with no description.
  - Only what can be set is there. Help on how to play is in How to play.
  - Over a table there are never bots or scoring: those are set before a game. The profile isn't a
    setting: it has its own page.
- **The profile is the player at the table** (`/profile`): the avatar behind a plate with the
  username, its card with a line, its backstory and its clothes, and every other avatar in sight.
  - A tap puts on what the player has, and only looks at what is locked, which says how it is won.
  - A face to choose is a `FaceTile` everywhere, with no flag on it.
  - Nothing moves from one avatar to the next.
- **How to play reads top down:** the controls first, then the examples, then the whole
  rulebook, the same in the table's menu and on the game's rules page. An example is one idea:
  a line or two, a picture with the game's own cards or pieces, and the result in words (never
  only a colour). What the picture claims is worked out by the game's rules, not typed. Keys
  are listed only where there is a keyboard (`appScreen.keys`), and so are they in the settings:
  a phone never reads about a computer's controls.
- **Other menus use progressive disclosure:** the main choice and sensible defaults first, detail
  one page down (a row with a summary of its value), and always one way back, top left.
- **Setting up a table is one screen, the same for every game, ready to start:** the number
  of players and who
  sits where stay in sight; every other option lives in a floating menu whose button says
  what is set. A menu comes from the bottom edge on a phone and is centered on a computer,
  closes with the ×, Escape, a tap outside or the phone's back button, and a single choice
  closes it by itself. A game only lists its options (`frontend/src/lib/setup/game.ts`); it
  has no setup screen of its own. One gold button per screen: the next thing to do. In a room that is
  Invitar while places are free and Empezar once they are full.
- **Every user-facing string goes through `t()`,** in Spanish and English.
- **No numbers for show.** A number is there because a player can use it: to play, to choose,
  to follow the score. How many games, songs or layouts the app has, or how many hands were
  simulated, is never said, and neither is the sentence around it.
- **The end's summaries are three tabs that share one box:** the general one and one per team,
  the viewer's first, with its animal. A team's has its own numbers under a row of its
  players, and each opens theirs: touching them again, the team's tab or going back climbs one
  level. A 1 v 1's team is its player. Everyone can open them all. The panel is as tall as its
  tallest summary, so changing tabs moves nothing; each summary scrolls by itself under the
  result and the tabs.
- **A medallion has the same name in every summary:** the general one says who leads it, a
  player's or a team's how much of it they have. The best hand and the best tally are their
  cards, stacked as in a hand, only the ones that make the tally, without a number. Luck is the difference with the
  table's (+0.9, −0.9), under a horseshoe or a rain cloud,
  or a level scale ("Ni fu ni fa") up to 0.3 away, when the general one names nobody.
- **The general summary's medallions say who with a face,** without the name: it is in the
  tooltip.
- **Every team has a name and an animal,** from one list of ten (`src/lib/teams.ts`).
  The animal is a white outline, with no colours nor details inside, in a pose no other has.
- **The end's title, score, buttons and summary have air between them,** as much as the
  screen's height allows (`--room` in `EndScreen.svelte`).

## Checklist for a UI change

- [ ] Does the board still get the whole window, with every control in the controls layer?
- [ ] On a computer, is the felt still only as big as the play area, with the floor around
      it, in 1 v 1, 2 v 2 and 3 v 3? Is the felt still the brightest thing on screen?
- [ ] Does every control keep its place in every state (greyed out, not gone)?
- [ ] Are the colours from the table above, with team colours only on teams?
- [ ] Does it work the same by mouse, finger and key?
- [ ] Is anything only there to teach the keys hidden by Tab?
- [ ] No page or panel scrolls sideways, and nothing goes past the window, at 360×640,
      390×844, 900×700, 1366×600 and 1920×1080?
- [ ] Are new animations on `--pace`, with reduced motion respected?
- [ ] Are strings in `t()`, in both languages, with game terms in Spanish?
- [ ] Is this guide updated if a rule changed?

## Research behind the controls

From the controls redesign (PR #52):

- **Calls ← poker clients.** Fold, call and raise always sit in the same three places,
  with the bet sizes (½ pot, pot, all-in) above raise. Truco maps onto it cleanly: No
  quiero or the deck is fold, Quiero is call, the truco ladder is raise, and the envido
  family is the sizing row.
  ([online interface basics](https://betterpoker.vercel.app/learn/absolute-beginner/positions-and-table-mechanics/online-interface-basics))
- **Cards ← digital card games.** Players drag cards from the hand onto the board, and the
  legal places light up (MTG Arena, Hearthstone, Pokémon TCG Pocket, Marvel Snap).
  ([Pokémon TCG Pocket critique](https://ixd.prattsi.org/2025/09/design-critique-pokemon-tcg-pocket-android-app/),
  [players prefer drag and drop](https://community.pokemon.com/en-us/discussion/1484/drag-and-drop-of-cards)).
  MTG Arena keeps its main button in a fixed corner
  ([hotkeys guide](https://mtgazone.com/arena-hot-keys-and-interface-guide-simplify-your-game-with-these-easy-tricks/)).
- **Signals ← ability bars and ping wheels.** Signals are quick team signals, which is what
  ping and communication wheels are for: hold, pick, release
  ([Apex's radial menu](https://uxdesign.cc/the-power-of-the-radial-menu-a-love-letter-to-apex-legends-from-a-ux-designer-and-perpetual-noob-1bec9b05e805),
  [Overwatch's wheel](https://overwatch.fandom.com/wiki/Communication_wheel)). On a phone the
  wheel gave way to a tray: under a finger it hid its own names, and nobody found it. On a keyboard
  they are a MOBA or MMO hotbar. League's quick cast with indicator (hold to aim, release to
  cast) is the hold-and-release model the bar and keys use
  ([casting modes](https://wiki.leagueoflegends.com/en-us/Quick_cast)).
- **Poker tables fill the screen.** The table is the whole window, and the controls sit
  over its edges: hence the board layer under the controls.
