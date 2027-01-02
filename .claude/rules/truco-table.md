---
paths:
  - "frontend/src/lib/components/**"
  - "frontend/src/lib/{gameSession.svelte,animation,controls,keys,playedCards,game,eventText}.ts"
  - "frontend/src/lib/truco/**"
---

# Truco's table and the shared components

How it looks, how it is played and why: `docs/table-design.md`. This is how it is built.

## The session and its beats

- `TrucoSession` (`gameSession.svelte.ts`) extends the kit's `TableSession` (`table-kit.md`) with truco's moves, its signals and the bots this browser hosts.
- The server sends each move with the table right after it, and a beat (`animation.ts`) shows that table. Never rebuild state from events.
- How long each event is shown is in `truco/times.ts`. The player's three speeds (`Timing` in the profile) go over it, and CSS animations follow with `--pace`.
- A bot's signal waits in `signals/waiting.ts` until the player looks at who made it.

## The table (`GameTable.svelte`)

- One viewer in first person, and two layouts: wide on a computer, vertical on a phone (`MOBILE_QUERY`, or `layout="mobile"`).
- It is a stack of layers: the board (`.layer-board`), the controls (`.layer-hud`, which let the pointer through but for their `.hit` parts), then the takeovers.
- The board keeps clear of the controls by their measured size: `--hud-left`, `--hud-top`, `--hud-bottom`.
- What is on the felt is sized from the play area in container units (`cqh`, `playedCardSize`), and the controls by `clamp()` over the window.
- **Every part is always in the page,** and a state switches it off with `off()` (`$lib/view`). Only dialogs and GameOver mount when they open.
- Each card keeps its key for the whole hand (`keptSlots`), and the action panel's slots never move (`panelSlots`).
- In interactive mode (`expands` in `ActionPanel`) the rarer moves open in a layer over the cards, so nothing under it moves.
- Keyed `{#each}` over cards use `cardKeys`: a repeated key stops the table from rendering.
- Playing the whole team (`mates`) keeps the table `fixed`: always seated from the first of them, with no pan and no signals bar.
  The hand in front goes with the turn while it is the one that plays (`follows` in the session), and stays when another is chosen with the arrows (`onMate`); a call to answer isn't a turn (`turnOf`).
  The calls of the one who is due are among the moves of any hand, and go out with their seat's token (`due` in `TrucoSession`).
  In a duel it is always its player's (`handOf`), with the arrows off; `due` darkens the ones that aren't due to play.
  A deal waits for its hand (`waitsForHand`), so no other's cards show first.

## Shared components

- `Tooltip.svelte` shows any element's plain `title`. Write a `title`, never a tooltip; an SVG gets it on a wrapper.
- `PageHeader` is a menu page's one way back; `MenuList` and `MenuRow` are its rows; `PanelDialog` is the panel over a table.
- Cards, avatars and suits come from `$lib/cards`, `$lib/englishCards` and `$lib/avatar/avatar`, never from a path written by hand: their URLs carry a hash, because they are cached for a year.
- The commands and the keys are in `keys.ts`: never two commands on one key.
