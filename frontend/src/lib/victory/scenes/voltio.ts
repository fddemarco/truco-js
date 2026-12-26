/** Voltio: an old arcade's night, and his chin at you. */
import { TOUCH, from, glide, rise } from "../build";
import type { Pose } from "../rig";
import type { Scene } from "../types";
import { words } from "./voltio.json";

export default {
  character: "voltio",
  words,
  body: { eyes: "wink", mouth: "grin", brow: 12, elbows: 24, lean: 8, tilt: -4, nod: -9 },
  around: (t) => {
    const poses: Pose = {
      ground: { y: rise(t, 0, 480) },
      sun: { y: 330 + glide(t, 1, 950) },
      "lights-0": from(t, TOUCH),
      "lights-1": from(t, TOUCH, 0.1),
      "lights-2": from(t, TOUCH, 0.2),
    };
    // The city, from the middle to the sides.
    for (let i = 0; i < 36; i++) {
      poses[`tower-${i}`] = { y: rise(t, 2, 700, Math.abs(i - 17.5) * 0.03) };
    }
    for (let i = 0; i < 9; i++) {
      const deep = (i + ((t * 1.6) % 1)) / 9;
      const y = 562 + 400 * deep ** 2.4;
      poses[`row-${i}`] = { y, scale: [1, 0.4 + 2 * deep], ...from(t, 3) };
    }
    return poses;
  },
} satisfies Scene;
