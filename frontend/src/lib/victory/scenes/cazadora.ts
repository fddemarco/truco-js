/** Cazadora: a ringed planet, and her ray gun, which has finished. */
import { FINISH, glide, pop, rise } from "../build";
import type { Scene } from "../types";
import { words } from "./cazadora.json";

export default {
  character: "cazadora",
  words,
  body: {
    left: { x: 160, y: 624 },
    right: { x: 452, y: 470 },
    lean: -5,
    eyes: "wink",
    mouth: "grin",
    brow: 11,
  },
  around: (t, view) => {
    const planet = view.tall ? { x: 40, y: 150, scale: 0.72 } : { x: -250, y: 330, scale: 1 };
    return {
      "stars-far": { x: glide(t, 0, 3700, 1.2) - t * 12 },
      "stars-near": { x: glide(t, 1, 3700, 1.2) - t * 34 },
      planet: { ...planet, turn: -14 - glide(t, 2, 50), scale: planet.scale * pop(t, 2) },
      ship: { y: rise(t, 3, 260) },
      gun: { turn: -70 + glide(t, FINISH, 360, 0.45), scale: 1.15 * pop(t, FINISH) },
    };
  },
} satisfies Scene;
