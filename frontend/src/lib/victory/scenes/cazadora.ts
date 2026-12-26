/** Cazadora: a ringed planet, and her ray gun, which has finished. */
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
  around: (t, view) => ({
    gun: { turn: -70, scale: 1.15 },
    "stars-far": { x: -t * 12 },
    "stars-near": { x: -t * 34 },
    planet: view.tall ? { x: 40, y: 150, turn: -14, scale: 0.72 } : { x: -250, y: 330, turn: -14 },
  }),
} satisfies Scene;
