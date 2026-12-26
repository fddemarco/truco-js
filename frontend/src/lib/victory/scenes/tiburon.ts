/** Tiburón: up to his waist in the sea, before a red sun, with a finger up. */
import { FINISH, from, glide, pop, rise } from "../build";
import type { Scene } from "../types";
import { words } from "./tiburon.json";

export default {
  character: "tiburon",
  words,
  body: {
    left: { x: 42, y: 432, hand: "one", turn: -8 },
    right: { x: 352, y: 628 },
    lean: 4,
    look: { x: -6, y: 0 },
    mouth: "grin",
    brow: 17,
  },
  around: (t, view) => ({
    "sea-far": { x: (t * 34) % 180, y: rise(t, 0, 500) },
    "sea-mid": { x: -((t * 56) % 180), y: rise(t, 1, 420) },
    "sea-near": { x: (t * 90) % 180, y: rise(t, 2, 320) },
    sun: { y: (view.tall ? 330 : 372) + glide(t, 3, 1000) },
    clouds: { x: glide(t, 3, view.wide + 900) - t * 14 },
    // It hangs from the corner of the mouth, which the grin pulls up.
    toothpick: { x: 32, y: -8, turn: -8, about: [312, 330], scale: pop(t, FINISH) },
  }),
} satisfies Scene;
