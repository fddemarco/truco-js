# 0017. The server rolls the dice, and the throw is a recording turned to land on them

- **Status:** Accepted
- **Date:** 2026-12-22
- **Pull request:** #103

## Context

Generala is played online by up to six people, so every screen has to show the same dice, and nobody may choose them. It is also a 3D table ([ADR 0016](0016-3d-tables-with-threejs.md)), where a die that falls, bounces and stops looks right only if physics moved it, and ADR 0016 keeps physics engines out of the app (Rapier is 1.65 MB compressed, ten times the 3D library).

The API is stateless and the table polls it: a throw has to be told in a few bytes, and someone who arrives late, or reloads, has to see it as the others did.

## Decision

- **The engine rolls.** `app/generala/` draws the numbers, on the server for an online game and in the browser's Python for a game on one device. What reaches a screen is the five numbers and a `seed`, which says how the dice tumble and nothing about the result.
- **The throws are recorded beforehand.** `pnpm bake-throws` runs Rapier in Node, once, and writes `throws.json`: ten throws for each number of dice, seen as they are or in a mirror, so twenty. The seed picks one. Rapier is a development dependency and is never shipped.
- **Each die is turned inside its path before it moves.** A recording always leaves the same face up. The drawn cube is rotated, by one of the turns that leave a cube in its own place, so that the server's number is on that face. The path, the bounces and the shadows don't change, and there is nothing to correct at the end.
- **The numbers stay hidden while the dice roll**, in the score sheet and in the words too: the table knows them before they stop.

## Options considered

- **Physics in the browser, reading the result from where the dice stop:** what a real table does, but each device would get other numbers, a player could forge theirs, and it weighs too much.
- **Physics in the browser, simulated ahead to find the face and turned to match:** fair and always different, and what some dice libraries do, but it needs the engine on every device and a pause to simulate.
- **Movements made by hand, without physics:** nothing to record, but five dice knocking each other look false at once.
- **A video or a sprite sheet for each result:** no freedom in the camera, and far heavier.
- **Recordings, turned to match** (chosen).

## Consequences

- A result can't be changed from the browser in an online game, and every seat and spectator sees the same throw. In a game on one device the engine runs in that device, as for every other game: whoever owns it could tamper with it, which matters to nobody else.
- The recordings weigh 92 KB compressed, loaded only with the 3D table and kept by the service worker like the rest of the app.
- There are twenty ways to fall for each number of dice. With the numbers changing it isn't noticed, but someone who plays a lot may recognise one. More recordings is one number in `scripts/bake-throws.mjs`; doubling them doubles the weight.
- The die's size, the felt's walls and the cup's mouth are part of the recordings: changing any of them means baking again.
- `throws.test.ts` checks that every recording ends flat, inside the felt, with no die on another, and with the wanted number up for every number and throw. Any later game with dice should use the same recordings.
