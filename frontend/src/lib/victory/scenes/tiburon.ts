/** Tiburón: up to his waist in the sea, before a red sun, with a finger up. */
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
    // It hangs from the corner of the mouth, which the grin pulls up.
    toothpick: { x: 32, y: -8, turn: -8, about: [312, 330] },
    clouds: { x: -t * 14 },
    sun: { y: view.tall ? 330 : 372 },
    "sea-far": { x: (t * 34) % 180 },
    "sea-mid": { x: -((t * 56) % 180) },
    "sea-near": { x: (t * 90) % 180 },
  }),
} satisfies Scene;
