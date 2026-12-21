# Textures are static images at a fixed size

2026-12-21. Accepted.

## Context

The wooden menus redrew their wood. First the grain was an SVG noise filter that ran on every
repaint, which made scrolling slow (PR #78 painted it once into a WebP). Then clicks still
redrew it: the image was stretched with `cover`, so each option that made the panel taller or
shorter rescaled the whole grain, visibly, and any change on the panel repainted the wood
under it.

## Decision

- A texture (wood, smoke) is a prebuilt image from `pnpm gen-cards`. No `feTurbulence` or
  other noise filter in a page.
- It tiles without a seam and is laid at a fixed size (`rem`) from a fixed corner. Never
  `cover` or `%` on a box whose height follows its content.
- On a panel whose content changes, the texture is a layer of its own (`.table-panel::before`,
  `will-change: transform`), so a click repaints the text and boxes, not the wood.
- CSS only names images that are in `static/`. Optional art gets its `url()` in the change that
  adds the file: a missing image is requested again each time the element comes back.

`frontend/src/lib/textures.test.ts` checks the parts a test can see.

## Consequences

Drawing work per click, headless Chromium, phone-sized screen: truco's formats 96–204 ms
before, 33–56 ms after; opening one of the setup's pages 19–70 ms before, 5–19 ms after. Each
panel costs one more layer of memory. `overflow: clip` rounds the panel's corners, so nothing
inside a `.table-panel` can hang outside it.
