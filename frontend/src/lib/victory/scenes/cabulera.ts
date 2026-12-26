/** Cabulera: a wheel of fortune, and it is hers: a little jump. */
import { glide, pop, rise } from "../build";
import type { Scene } from "../types";
import { words } from "./cabulera.json";

export default {
  character: "cabulera",
  words,
  body: { eyes: "shut", mouth: "laugh", elbows: 22, lean: -10, tilt: 4, hop: 44 },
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
    };
  },
} satisfies Scene;
