/** Cabulera: a wheel of fortune, and her coin, with a clover on both sides. */
import { FINISH, glide, pop, rise } from "../build";
import type { Scene } from "../types";
import { words } from "./cabulera.json";

export default {
  character: "cabulera",
  words,
  body: {
    left: { x: 92, y: 402, hand: "open", turn: -22 },
    right: { x: 462, y: 432, hand: "pinch", turn: 8 },
    lean: -5,
    eyes: "shut",
    mouth: "laugh",
  },
  around: (t, view) => {
    const scale = view.tall ? 0.74 : 0.92;
    return {
      stars: { y: -glide(t, 0, 1800) },
      moon: {
        x: view.tall ? -226 : -view.wide * 0.4,
        y: (view.tall ? -60 : 150) - rise(t, 1, 900),
        turn: 12,
      },
      // It spins fast, and slower and slower.
      wheel: { y: 330, scale: scale * pop(t, 2), turn: 24 * t - glide(t, 2, 540, 2.4) },
      pointer: { y: 330 - 520 * scale - rise(t, 3, 700) },
      "prop-right": { x: 462, y: 432, scale: pop(t, FINISH) },
    };
  },
} satisfies Scene;
