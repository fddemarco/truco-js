/** Roca: sunset in the pampa, his mate, and no hurry at all. */
import { FINISH, glide, pop, rise } from "../build";
import type { Scene } from "../types";
import { words } from "./roca.json";

export default {
  character: "roca",
  words,
  body: { left: { x: 206, y: 634 }, right: { x: 356, y: 556 }, lean: 2, brow: 11 },
  around: (t, view) => ({
    far: { y: rise(t, 0, 500) },
    field: { y: rise(t, 0, 500, 0.1) },
    sun: { y: 440 - glide(t, 1, 1000 - view.top, 1.2) },
    clouds: { x: glide(t, 1, view.wide + 900, 1.4) - t * 14 },
    mill: {
      x: view.tall ? -238 : -view.wide * 0.36,
      y: 640 + glide(t, 2, 700, 0.6),
      scale: view.tall ? 0.8 : 1,
    },
    blades: { turn: t * 60 },
    tree: {
      x: view.tall ? 300 : Math.min(view.wide * 0.43, 520),
      y: 690,
      scale: 0.95 * pop(t, 3),
    },
    fence: { y: rise(t, 3, 300, 0.15) },
    grass: { y: rise(t, 3, 200, 0.25) },
    "prop-right": { x: 356, y: 556, scale: pop(t, FINISH) },
  }),
} satisfies Scene;
