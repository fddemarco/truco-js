# 0016. 3D tables are drawn with three.js, and only show what the rules decided

- **Status:** Accepted
- **Date:** 2026-12-22
- **Pull request:** #102

## Context

Every table so far is flat: HTML and CSS. Two games need depth to be what they are: following the cup that hides a ball, and Generala's dice thrown from a cup. That brings the app its first graphics library, which every device that installs the app downloads, and a kind of screen that some browsers can't draw.

It also brings a doubt a card game doesn't have. When something is thrown or shuffled before your eyes, the picture could decide the result, or show one that isn't the real one. The cup game is known as a street scam, so it has to be fair, and it has to be possible to check it.

Measured, minified and gzipped, in October to December 2026: three.js 0.187 with what these tables use 151 KB (the built chunk); Threlte (Svelte components over three.js) about 207 KB; three.js's WebGPU build 265 KB; Babylon.js 411 KB; the Rapier physics engine 1.65 MB.

## Decision

- **three.js, alone, with its WebGL renderer.** Things are painted and shaped in code: no model or image is downloaded.
- **One stage for every 3D table,** `frontend/src/lib/stage/`: the light, the camera, the room, the clock. It knows no game. A game adds its scene (`lib/<game>/scene.ts`).
- **Loaded only at a 3D table,** by a dynamic import. No page, component or other module imports three.js or a scene directly.
- **A scene decides nothing.** The rules (TypeScript for a one-player game, the server for a table game) give the whole result before anything moves, and the scene draws it. In the cup game a shuffle is its list of swaps, fixed before the first one; the answer is that list followed step by step; and the ball is part of its cup in the scene, so it can't be anywhere else.
- **No physics engine in the app.** Movements are plain functions of time.
- **Every 3D table has a flat one** behind the same interface (`CupShow` for the cup game), for browsers without WebGL and for the component tests.

## Options considered

- **CSS 3D or a canvas in 2D:** no library, but no real light, shadows or glass, and a die turning in CSS looks like a box. Good enough as the flat table, not as the main one.
- **Threlte:** its components fit Svelte, but it adds a third to the weight, and these tables are a few objects moved by hand, frame by frame, where components help little.
- **WebGPU:** faster for big scenes, heavier to download, and it still needs WebGL behind it on older phones. These scenes have about 60 draw calls.
- **Babylon.js:** a whole engine, at almost three times the size.
- **Physics in the browser, with the result read from where things stop:** the result would come from the player's own browser, would differ between devices and could be forged. It also weighs ten times the library.
- **three.js alone** (chosen).

## Consequences

- Whoever installs the app downloads about 170 KB more (the library and the scenes, compressed), since the service worker keeps the whole build for offline play. Whoever only visits other games' pages doesn't.
- three.js changes between versions without a stable API: its version is pinned exactly, and moving it means looking at every 3D table again.
- The cup game's shuffle is decided in the player's browser (ADR 0013), so someone who reads the page's memory can know where the ball is. That is fine alone. An online ranking or prizes would need the server to keep the shuffle, and even then the browser must know the swaps to draw them.
- Tests can't see a picture: they check the paths (no cup moves more than half a place between two frames, none goes through another, the ball ends where the swaps say) and play on the flat table. How a scene looks is checked by eye.
- An old phone may draw slowly. The stage draws only while something moves and lowers its resolution when it falls behind, and the shuffle slows down instead of skipping.
