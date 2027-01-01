# The light of the 3D tables is faked

- **Status:** Accepted
- **Date:** 2027-01-01

## Context

The 3D tables (ADR 0016) were lit the way films are: three lights, a shadow map and a picture of the room reflected in every material (three.js's `MeshStandardMaterial`), worked out for each pixel of each frame.
A phone has many pixels and a weak graphics chip, so a table took long to draw and the stage had to lower its resolution.

Measured without a graphics chip (Chromium's SwiftShader, so only the proportions mean something), a 390 × 844 window at two pixels for each of the window's, in milliseconds for each frame:

- The cup game took 286 and generala 352.
- A quarter as many pixels took a third of the time: the cost is in the pixels, and the shapes hardly count.
- Without reflections the cup game took 201, without shadows 248.

## Decision

The light is faked, as the games of the nineties did (`lib/stage/light.ts`):

- **Light at the corners.** How much a thing faces the lamp, the window and the room is worked out for each corner of its shape and blended between them.
- **A painted shine.** What is smooth shows a small painted picture of the room, found by which way it faces.
- **One sum for the lamp's pool,** the same for everything on the table.
- **Painted shadows.** Nothing casts one: a soft patch goes under each thing, longer on the side away from the lamp, and fades as the thing goes up (`contact`, and `slab`'s `stands` and `inside`).

Everything is made of `Surface`, never of three.js's lit materials, and there are no lights in a scene.
A device that is still late gets as few pixels as it needs at once, and the next tables start there.

The same measure now gives about 100 for the cup game and 125 for generala; backgammon, in a 1366 × 768 window at one pixel for each, went from 303 to about 130.

## Options considered

- **Simpler real lights** (`MeshLambertMaterial` for the wood and the felt): 225 and 270, a fifth less, and the colours had to be matched by hand.
- **Drawing only the part of the picture that moved:** identical pixels and about 40% less time with a still camera, but nothing while the camera moves, and a lot of code that has to know everything a scene may change. It can still be added on top.
- **The light painted in the textures for good:** the cheapest, but the lamp can be switched off and swings with the game, and dice and cups turn.
- **Flat colours, with no light at all:** about a third cheaper than this one, and a die or a cup loses its shape.
- **Fake light** (chosen).

## Consequences

- A shadow no longer has the shape of what casts it, and nothing throws one on another thing: a thing that stands or lands somewhere needs its own `contact`.
- A big flat thing is lit from its few corners, so its light comes from the same way all over it; the pool is what makes the middle brighter.
- Felt, leather and pips have no relief, only darker and lighter grain.
- `light.ts` replaces parts of three.js's own shader, so moving the pinned version can break it: its test fails if a part it replaces is gone.
- All the things share one light (`LIGHT`), so two tables open on one page would share their lamp.
