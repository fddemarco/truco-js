---
paths:
  - "frontend/src/lib/components/**"
---

# Truco's table and the shared components

## Frontend

- `frontend/src/lib/components/`: reusable components + colocated *.test.ts (menus: MenuList (titled card of rows), MenuRow (icon, title, summary line, chevron;
  link, button or "coming soon"), PageHeader (back link + title: every menu page has one way back, top left), Icon;
  Tooltip: the app's one tooltip, in the layout: shows any element's plain `title` at once in the browser's place, so components only write `title` (an SVG gets it on a wrapper, not `<title>`);
  PlayingCard: face, dorso or comodín; Avatar: a character showing a seña;
  CharacterPicker; WelcomeDialog; GameTable: first-person 3-3 table for one viewer, camera on one player across, played stacks, beat animations, envido numbers ("son buenas") as bubbles over each player, ENVIDO_STAGGER_MS (0.3 s) apart and up until the envido ends, the best so far in gold like the card winning a ronda, one layout per device, always filling the window, in layers (`.layer`, each absolute over the whole scene with its own z-index: the board `.layer-board`, the controls `.layer-hud` over it, which let the pointer through but for their `.hit` parts, then GameOver, PartyReveal and the like): the board fills the window (on a computer a wooden floor fading into a void at the edges, with the table's felt under the play area only, narrower with fewer players, the hand and controls on the floor;
  on a phone the felt fills the screen; the players and played cards sit in one play area that fills the room the controls leave (no wider than 1.8× its height, no taller than its width / 1.2) with everything in it sized from it in container units (`cqh`), and keep clear of the controls by their measured size, `--hud-left`/`--hud-bottom` on a computer, `--hud-top`/`--hud-bottom` on a phone;
  the camera pans within the felt's edge and turns only a notch, 1.5° a column;
  turning is done on the players or the look keys); on a computer the controls are Jugadas (a book icon) in the top right corner, a rail on the left (☰ at its top, Scoreboard and PartyHud (scrolling up and down, never sideways), the prompt) and the dock at the bottom (TableInputs and SenaBar on the left (with partners;
  the SenaBar only while key hints are on), MyHand in the middle, ActionPanel on the right), sized by clamp() over the viewport in `.scene.desk` and narrowed for fewer players by `data-cols`;
  the mazo sits in the dealer's pile on the felt and flying cards measure their start and end from the layout;
  every move made at once, by its button, card or key (a card key plays the card dealt in its place, `keptSlots`);
  full screen only on a touch screen, from the menu (`lib/screen.svelte.ts`), never on a computer, whose browser has its own;
  Tab shows or hides the keys on the cards and cantos and the SenaBar, part of learning the keys (the profile's `keyHints`;
  seña keys work either way), the ☰ menu (hover only) has how to play (HowToPlay in a PanelDialog), settings (SettingsDialog, over the table: `.claude/rules/settings.md`) and leaving, Jugadas (top right, the same book icon as on the phone) opens MoveLog on hover only;
  every part of either layout is always in the page and switched off with `off()` ($lib/view.ts) instead of mounted on demand (only the dialogs and GameOver mount when they open);
  on a phone (MOBILE_QUERY, or `layout="mobile"`) a vertical table instead: score strip on top, sideways swipes turn to another player, the dock holds MyHand, the prompt and the same ActionPanel at the bottom, the viewer's own face holds the SenaWheel, menu and moves open on tap, a phone on its side is asked to turn upright;
  GameOver over the table once the partido ends (win/lose animation, new game / home, fun facts as medallion tiles from static/ui/stats/: short title, avatar, value or cards;
  the sentence is a hover/focus tooltip; StatTile draws one; a tab per player after the general one, open to everyone: PlayerSummary, the same medallions with that player's numbers and the facts they lead), built from Scoreboard (floating left plaque: tally squares of five strokes, +N gains, ronda pips, the mano's kind as an icon (HandKindIcon: redonda arrows going round, pica-pica two arrows meeting), envido/truco markers, team hover card), SeatBadge (team ring, mano and a pie per team, the viewer's lighter, focus/dim), Hand (another player's cards, face down or shown;
  fanned only when open; played stacks spread on hover instead), MyHand (the viewer's own hand on both layouts: a click or tap plays a card, or drag it up onto the felt;
  keys shown on a computer while key hints are on;
  for whoever plays their whole team, `mates`, an arrow beside it goes round the partners, amber while the move is with one of them, and the señas' bar and hint are left out;
  their table is `fixed`: always seated from the first of them, no pan and no face growing across, while the seat they look at still follows the acting one for the señas), MoveButton (a move's button: acts at once;
  with nothing to do it stays in place, greyed out and disabled), ActionPanel (the moves like a poker client's action panel, slots that never move: the envido row (Envido, Real, Falta: the bet sizes), then fold / call / raise (No quiero, Son buenas or the mazo;
  Quiero, Aceptar perdón or your tanto; the next truco level), then a row for the rarer moves and other numbers, kept when empty;
  a slot with nothing legal shows its usual move greyed out (the mazo, Quiero, the next truco level from `trucoLevel`);
  one colour per family everywhere, all of the same weight so no move looks favoured: Quiero violet, No quiero teal (no green go / red stop), the truco ladder amber, the envido sky, the mazo slate as an icon;
  never the teams' indigo and rose), SenaBar (the señas as an ability bar, 2 × 4 slots in key order (1–4, 5–8) with your face making each and its key: hold 0.2 s to start, let go to send;
  strict mode only the turn's legal ones), SenaTray (the phone's: the same eight faces with their meaning, over the hand and the moves, opened from the Señas button or your own face; a tap makes a short seña, holding a longer one, and it closes once made), ControlScheme (how each move is played: at the top of HowToPlay), Mazo (shuffle), MoveLog (floating panel, shown while the Jugadas button or the panel is hovered;
  envido cantos with their stakes, envido results with every player's envido), HowToPlay (over the table and at /truco/rules: the controls, truco's examples from lib/tutorial/guide.ts and the señas with the face that makes each), ScoringEditor;
  tutorial/: Lesson (one level a step at a time: tap an option or type a number, the explanation right after, Atrás back to earlier steps with their answers kept, then score, practice game and next level), Cheatsheet (the machete: one formula at a time over its chart), ChampionHint (the tutorial's assisted mode: the champion badge pops up with the card or canto it would play;
  Ocultar folds it to the badge, Hacerlo plays it), ChampionWhisper (casual play's: a small badge whispering the line for WHISPER_MS (2 s), fading in and out, no buttons), ResultMarker (a ronda result from your side: win blue check, lose red cross, parda gray equals;
  the colour guide over ronda, mano and table steps) and TutorialStat (a step's chart, by name: bars and plots, no tables))
