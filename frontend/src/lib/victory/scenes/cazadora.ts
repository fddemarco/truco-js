/** Cazadora: a ringed planet, and a wink from her ship. */
import { glide, pop, rise } from "../build";
import type { Scene } from "../types";
import { words } from "./cazadora.json";

export default {
  character: "cazadora",
  words,
  body: {
    eyes: "wink",
    mouth: "grin",
    brow: 11,
    elbows: 20,
    lean: 8,
    tilt: -5,
    look: { x: 5, y: 0 },
  },
  around: (t, view) => {
    const planet = view.tall ? { x: 40, y: 150, scale: 0.72 } : { x: -250, y: 330, scale: 1 };
    return {
      "stars-far": { x: glide(t, 0, 3700, 1.2) - t * 12 },
      "stars-near": { x: glide(t, 1, 3700, 1.2) - t * 34 },
      planet: { ...planet, turn: -14 - glide(t, 2, 50), scale: planet.scale * pop(t, 2) },
      ship: { y: rise(t, 3, 260) },
    };
  },
} satisfies Scene;
