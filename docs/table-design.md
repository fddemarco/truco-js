# Table design guide

The look and feel of the game table, written as guardrails: the rules a UI change must keep,
why each rule exists, and the research and decisions behind them. Read it before you change
the table (`frontend/src/lib/components/GameTable.svelte` and the parts it draws), the setup
pages or any in-game dialog. A new table game (escoba, chinchón...) follows the same rules
through the shared table kit (`frontend/src/lib/table/`).

When a change breaks a rule here on purpose, change the rule in this file in the same pull
request and add a line to the [decision log](#decision-log).

## Principles

1. **The table is the game.** The board (felt, players, played cards) gets the most room in
   every window. Controls float over it. They never take space away from it.
2. **Nothing moves under your hand.** Every control has a fixed place. When it can't be
   used, it greys out and stays where it is. It never disappears and never shifts other
   controls.
3. **No move looks recommended.** Every canto has the same visual weight. Colour says which
   family a move belongs to, never whether it is a good idea.
4. **One rule on every device.** A card, a canto or a seña works the same way by mouse,
   finger or key. Phones and computers get different layouts, not different rules.
5. **Learn the keys, then hide them.** Key hints help you learn. Tab hides them, along with
   everything that is only there to teach the keys.
6. **Game terms stay in Spanish.** Mano, envido, truco, quiero, señas, pica-pica... stay in
   Spanish in every language, in buttons and help text too.
7. **A wide window shows a room, not more felt.** The felt is as big as what is on it.
   Whatever room is left over is scenery (a floor that fades into a void), never empty
   green. See [Scenery](#scenery).

## Layers

The table is a stack of layers. Each layer is positioned over the whole scene
(`position: absolute; inset: 0`) and has its own z-index. A layer never makes room for the
one above it.

| Layer                   | What is in it                                                                                                                                                                                                    | z-index                           |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| Board (`.layer-board`)  | the floor, the felt, the seats, the played cards and the mazo, cards in flight, banners and the deal countdown                                                                                                   | `--z-board` (0)                   |
| Controls (`.layer-hud`) | desktop: the rail (☰, scoreboard, Modo Fiesta, prompt), Jugadas top right and the dock (TableInputs, the señas bar, the hand, the action panel). Phone: the top bar, the mano strip, the dock, voice and camera | `--z-hud` (10)                    |
| Panels                  | the menus and the move log (desktop, hanging from the rail), the phone's sheets and their backdrop (inside the controls layer, above its other parts)                                                            | higher, inside the controls layer |
| Takeovers               | PartyReveal, GameOver, the phone's turn-upright notice; GameSettings and Modo Fiesta's dialogs (fixed, above the scene)                                                                                          | 50 and up                         |

Rules:

- **The floor and the felt are both board.** The floor, the felt and everything on them
  are in the board layer; the controls float over them and never take room from the felt.
  What goes on the floor and what goes on the felt is in [Scenery](#scenery).
- **The play area fills the room, and everything in it grows with it.** On a computer the
  players and their cards sit in one play area that takes the room the controls leave, in
  sane proportions (no wider than 1.8 times its height, no taller than its width over 1.2).
  The avatars, hand backs, the mazo and the played cards are sized from it (container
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
  cards, the mazo and cards in flight go on the felt. The viewer's hand, the controls, the
  rail and the dock sit on the floor (computer) or float over the felt's edge (phone).
- **The felt's size comes from the players, never from the window.** It wraps the play area
  (`.camera`), which grows with the window in the proportions under
  [Layers](#layers). Fewer players along a side make it narrower (`--side` by `data-cols`:
  0% at 3 v 3, 8% at 2 v 2, 22% at 1 v 1), so a 1 v 1 on a wide screen is a small table on
  a big floor, not a stretched felt.
- **The floor is one layered background on `.scene.desk`,** from the top: a radial void
  (`ellipse 75% 70% at 50% 42%`, clear to 30%, `rgb(6 3 1 / 0.92)` at the edge), a 50%
  darkening, the wood pattern (`/ui/wood-grain.webp`, 34rem tiles, the grain of the menus'
  `.table-panel`: ring stripes bent by `feTurbulence` noise, drawn once by `pnpm gen-cards`;
  as an SVG background the browser ran the noise again on every repaint), and
  `#2a1d14` under it all. It is pure CSS, and static: no animation, no blur, no parallax, so it
  costs nothing per frame.
- **The floor stays dark and quiet.** The void keeps the eye on the felt: the brightest
  thing on screen is the table, never the scenery. Don't add props, logos, light sources or
  texture to the floor that compete with the cards. Any new scenery (walls, a lamp, a room)
  goes on `.scene.desk` under the void, in the board layer, and must pass the same test.
- **Controls on the floor read on dark wood.** A control that sits off the felt uses
  `.table-panel` / `.table-glass` or its own dark backing; don't rely on the felt's green
  behind it.

## Layout

- **Nothing grows past the window.** No page scrolls as a whole, and nothing scrolls
  sideways. A part that can outgrow its place scrolls up and down inside itself (`min-h-0`,
  `overflow-y-auto`), like the rail's scoreboard.
- **Clip, don't hide.** The scene uses `overflow: clip`, not `hidden`: a hidden overflow can
  still be scrolled by focus or `scrollIntoView`, which slid the whole table sideways.
- **Size from the room there is.** Use `clamp()` over `dvh` and `dvw`, grid
  `minmax(0, 1fr)` or a parent's `%`, never fixed pixels. The table's sizes live as CSS
  variables in `.scene.desk` and `.scene.phone` (`--seat-*`, `--hand`, `--back-*`,
  `--mazo`), and `data-cols` narrows the felt when fewer players sit at a side.
- **Spectators take no room.** A spectator has no hand and no moves, so the table keeps no
  room for them; the server sends them no card information (no hand, no tanto, no señas).
- **One layout per device.** A phone (`MOBILE_QUERY`) gets the vertical touch table, and a
  computer gets the wide one. There is no second layout for a state.
- **Parts stay in the page.** A state (open, answering, spectator) switches a part off with
  `off()` from `$lib/view` (invisible, inert, keeps its room) or with a class. Never add or
  remove a part on demand. Only GameSettings and GameOver mount when they open.
- **Played cards** follow `playedCardSize`: 3.5rem at a full table, as big as two stacks fit
  with fewer players, times the player's card size (Ajustes > Cartas). When two stacks
  don't fit one above the other, they move apart sideways.
- **The camera turns only a notch:** 1.5° per column toward the player across in focus, and
  it pans only within the felt's edge. Everything on the table lies flat in the camera's one
  plane (no `preserve-3d`), so every card can be hovered.

## Colour

| Use            | Colours                                                                                                              | Never                                     |
| -------------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Teams          | indigo (team 0), rose (team 1): seat rings, score dots, ronda pips                                                   | on moves or anything else                 |
| Envido family  | sky                                                                                                                  |                                           |
| Truco ladder   | amber                                                                                                                |                                           |
| Quiero         | violet                                                                                                               | green ("go")                              |
| No quiero      | teal                                                                                                                 | red ("stop")                              |
| The mazo       | slate, as an icon                                                                                                    | a darker "give up" shade                  |
| Mano kind icon | Redonda (arrows going round) neutral, Pica-pica (two arrows meeting) amber, so a duelo stands out; the name on hover |                                           |
| Floor          | dark walnut (`wood-grain.webp`, darkened by half) fading to near black (`rgb(6 3 1)`) at the edges                   | green, or anything brighter than the felt |
| Prompt         | emerald (your move), amber (answer), slate (wait), indigo (result)                                                   |                                           |
| Ronda results  | win blue check, loss red cross, parda grey equals (tutorial)                                                         |                                           |

Every move button has the same weight: a 500→600 gradient, an 800 edge and white text. Amber
gets its own darkest text, at the same contrast. A disabled move loses its colour (greyscale,
dimmed) but keeps its shape and label.

Screens that belong with the game (setup, in-game dialogs, the key map) use `.theme-table`
(dark wood and amber) with `.table-panel` or `.table-glass`. Inside it, don't rely on indigo
for team colours. Don't blur anything over the live table: a `backdrop-blur` over the
animated felt held the page at about 15 fps.

## Controls

### Cantos: the action panel

Laid out like a poker client's action panel (`ActionPanel`, slots from `panelSlots`), at
the bottom right on a computer and along the bottom on a phone:

| Row                        | Slots                                                                                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Envido (the bet sizes)     | Envido · Real envido · Falta envido (the all-in)                                                                                                       |
| Main (fold / call / raise) | No quiero, Son buenas or the mazo · Quiero, Aceptar perdón or your tanto · Truco, then Quiero retruco / Quiero vale cuatro                             |
| Extras                     | the rarer moves (interactive mode), truco levels past the next one (skipping the chain, 12.3), other numbers to declare. The row stays even when empty |

- **A slot never moves and never disappears.** With nothing legal, it shows the move it
  usually holds (the mazo, Quiero, the next truco level), greyed out and disabled, with no
  key badge. Invisible slots looked like a bug.
- **Moves act at once:** a click, a tap or their key. There is no hold to confirm and no
  confirmation dialog.
- **Irse al mazo is an icon** (a card going onto the deck, plus people for the whole team),
  with its name as its label and tooltip.

### Cards

- **One hand component** (`MyHand`) on both layouts. A click or a tap plays a card, and so
  does dragging it up onto the felt.
- **Playable cards light up.** "Your turn" needs no words, so the prompt hides on your move.
- **The prompt is short and direct:** what happened and what you decide, in a few words
  ("Fanfarrón: Envido. ¿Querés?"), never instructions on which button to press: the buttons
  are right there.
- **A card keeps its key for the whole mano** (`keptSlots`). With S D F on cards 1 2 3,
  playing the second leaves S and F on the other two.

### Señas

- **The one held input.** A seña starts once held 0.2 s (`SENA_PRESS_MS`, the camera's too),
  lasts as long as it is held, and is sent on release. How long you hold it is the seña.
- **On a computer: an ability bar** (`SenaBar`), 2 × 4 slots in key order (1–4 on top, 5–8
  below), your own face making each seña. In strict mode only the turn's legal señas are
  enabled; the others are dimmed in place.
- **On a phone: a ping wheel** (`SenaWheel`) on your own face. Press and hold, slide onto a
  seña, rest there 0.2 s and it starts. The centre cancels.
- **The bar is part of the key hints.** Tab hides it with the keys. Keys 1–8 still make
  señas while it is hidden.
- **Señas are seen face to face:** only the player across in focus (14.4). The table shows
  who is looking at whom (the gaze marker).

### Keys

- **Preset "qwerty", by frequency and ergonomics:** the left hand on the keys and the right on
  the mouse. Cards S D F; Quiero E, No quiero W, Truco R; Envido T, Real G, Falta B; the
  mazo Q, the team's mazo Z; señas 1–8. Custom keys go over it, never two commands on one
  key.
- **Tab toggles the key hints** (the profile's `keyHints`, kept between games): the keys on
  cards and cantos, and the señas bar. Hidden hints change nothing about what the keys do.
- **Turning to another player:** click them, or use the arrow keys. There are no turn
  buttons.

## Motion and timing

- The player sets three speeds in Ajustes > Velocidad (`Timing`): the animations (a
  multiplier, 2× by default; CSS animations read it as `--pace`), how long a canto stays
  said (`cantoMs`, 0.55 s), and the least time a seña seen stays up (`senaMs`, 0.1 s). New
  animations must follow `--pace`.
- Bots think 0.45–1.35 s before a move, and the table shows thinking dots meanwhile. Envido
  numbers come up 0.3 s apart (`ENVIDO_STAGGER_MS`), the best so far in gold.
- Respect `prefers-reduced-motion`: animations shorten or stop, and nothing is lost.

## Screens and chrome

- **No full screen of the app's own on a computer.** The browser's F11 is the only one. On
  a phone, the installed app opens full screen from its icon, and a full-screen button sits
  in the homes' corners and the table menu (not on iPhones, which refuse it).
- **The same two corners on every device:** the menu (☰, a hamburger) top left, with how to
  play, settings and leaving; Jugadas (a book, the mano's ledger) top right, with the move
  log. Icons only, named on hover and for screen readers. They open on hover on a computer
  and on a tap on a phone.
- **In-game settings** never include bots, the profile or scoring: those are set before a
  game.
- **Menus use progressive disclosure:** the main choice and sensible defaults first, detail
  one page down (a row with a summary of its value), and always one way back, top left.
- **Every user-facing string goes through `t()`,** in Spanish and English.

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

- **Cantos ← poker clients.** Fold, call and raise always sit in the same three places,
  with the bet sizes (½ pot, pot, all-in) above raise. Truco maps onto it cleanly: No
  quiero or the mazo is fold, Quiero is call, the truco ladder is raise, and the envido
  family is the sizing row.
  ([online interface basics](https://betterpoker.vercel.app/learn/absolute-beginner/positions-and-table-mechanics/online-interface-basics))
- **Cards ← digital card games.** Players drag cards from the hand onto the board, and the
  legal places light up (MTG Arena, Hearthstone, Pokémon TCG Pocket, Marvel Snap).
  ([Pokémon TCG Pocket critique](https://ixd.prattsi.org/2025/09/design-critique-pokemon-tcg-pocket-android-app/),
  [players prefer drag and drop](https://community.pokemon.com/en-us/discussion/1484/drag-and-drop-of-cards)).
  MTG Arena keeps its main button in a fixed corner
  ([hotkeys guide](https://mtgazone.com/arena-hot-keys-and-interface-guide-simplify-your-game-with-these-easy-tricks/)).
- **Señas ← ability bars and ping wheels.** Señas are quick team signals, which is what
  ping and communication wheels are for: hold, pick, release
  ([Apex's radial menu](https://uxdesign.cc/the-power-of-the-radial-menu-a-love-letter-to-apex-legends-from-a-ux-designer-and-perpetual-noob-1bec9b05e805),
  [Overwatch's wheel](https://overwatch.fandom.com/wiki/Communication_wheel)). On a keyboard
  they are a MOBA or MMO hotbar. League's quick cast with indicator (hold to aim, release to
  cast) is the hold-and-release model the bar and keys use
  ([casting modes](https://wiki.leagueoflegends.com/en-us/Quick_cast)).
- **Poker tables fill the screen.** The table is the whole window, and the controls sit
  over its edges: hence the board layer under the controls.

## Decision log

| PR  | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| #52 | Poker-style action panel with fixed slots; one hand component with drag onto the felt; señas as an ability bar (computer) and a ping wheel (phone); hold to confirm every move (later dropped, #56)                                                                                                                                                                                                                                                                                                                                                                                                                         |
| #54 | One table layout per device; nothing past the window; sizes from `clamp()`; parts switched with `off()` instead of mounted                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| #56 | Moves act at once (no hold to confirm; señas stay held); cards keep their key for the whole mano; Tab toggles the key hints; neutral move colours (Quiero violet, No quiero teal, no green or red, no team colours); the mazo as an icon; the camera turns 1.5° a column (was 6°); señas bar in key order; no blur over the live table; the rail never scrolls sideways                                                                                                                                                                                                                                                     |
| #57 | The mano's kind always shown (Redonda / Pica-pica chip); no app full screen on a computer; no scrollbar at the end of a partido; the scene clips instead of hiding                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| #61 | The board is its own layer under the controls (on a computer a felt filling the window was tried, then a wooden floor with a void came back around a bounded table; the phone keeps its full felt); the controls float over it and let the pointer through; disallowed cantos grey out in place; the señas bar hides with the key hints; the play area fills the room and everything in it scales with it (a fixed 56 × 38 rem cap was tried first and left big windows mostly empty felt); spectators take no room and see no señas; the mano's kind as an icon in the scoreboard, its row centered; short, direct prompts |
