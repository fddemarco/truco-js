---
paths:
  - "frontend/src/lib/story/**"
  - "frontend/src/routes/truco/story/**"
---

# Truco's story mode

What it is and its rules: `docs/story-mode.md`.
Why the progress is on the device: `docs/adr/2026-12-27-story-progress-stays-on-the-device.md`.
It is behind the `story` flag, and `/dev` starts it at any league.

- `lib/story/tiers.ts`: the leagues (`TIERS`): rivals in the order the player meets them, the champion last, each with its bot (a key of `botSpec`, `lib/bots/roster.ts`: `~15` is 15% of moves at random), its version of truco and the series.
  A tier's `id` is stored on players' devices: it never changes.
- `lib/story/league.ts`: the rules, pure: `rounds`, `due` (the matches between rivals to play by now), `standings`, `nextFor` (what the player has ahead), tie-breaks, `parseLeague`. Team 0 is the player.
- `lib/story/field.ts`: plays what is due with the rivals' bots. It brings the bots' weights, so import it only when needed (`await import`).
- `lib/story/story.svelte.ts`: what is kept (`localStorage` `story`) and every change to it. Whatever is read back is checked: a new field needs its place in `parseStory`.
- `lib/story/partido.ts`: deals a partido (`createTable`), and `tell` listens to truco's table (`TrucoPage`) for its end. Only the game in `story().table` counts, once.
- A table that belongs to something else goes back there with `TableShell`'s `back`; the shared kit knows nothing about the story.
- Its texts are in `lib/truco/messages.ts`. The player's character never speaks, and nothing says whether it is Novato or Novata.
