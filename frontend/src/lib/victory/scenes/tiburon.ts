/** Tiburón: up to his waist in the sea, before a red sun. He lifts his chin. */
import { glide, rise } from "../build";
import type { Scene } from "../types";
import { words } from "./tiburon.json";

export default {
  character: "tiburon",
  words,
  body: {
    mouth: "grin",
    brow: 17,
    elbows: 14,
    lean: 6,
    tilt: -2,
    nod: -5,
    look: { x: -7, y: 0 },
    lift: 16,
    long: 0.7,
  },
  around: (t, view) => ({
    "sea-far": { x: (t * 34) % 180, y: rise(t, 0, 500) },
    "sea-mid": { x: -((t * 56) % 180), y: rise(t, 1, 420) },
    "sea-near": { x: (t * 90) % 180, y: rise(t, 2, 320) },
    sun: { y: (view.tall ? 330 : 372) + glide(t, 3, 1000) },
    clouds: { x: glide(t, 3, view.wide + 900) - t * 14 },
    // It hangs from the corner of the mouth, which the grin pulls up.
    toothpick: { x: 32, y: -8, turn: -8, about: [312, 330] },
  }),
} satisfies Scene;
