/** Voltio: an old arcade's night, and both fingers at you. */
import { FINISH, from, glide, rise } from "../build";
import type { Pose } from "../rig";
import type { Scene } from "../types";
import { words } from "./voltio.json";

export default {
  character: "voltio",
  words,
  body: {
    left: { x: 104, y: 486, hand: "one", turn: -28 },
    right: { x: 440, y: 486, hand: "one", turn: 28 },
    lean: 6,
    eyes: "wink",
    mouth: "grin",
    brow: 12,
  },
  around: (t) => {
    const poses: Pose = {
      ground: { y: rise(t, 0, 480) },
      sun: { y: 330 + glide(t, 1, 950) },
      "lights-0": from(t, FINISH),
      "lights-1": from(t, FINISH, 0.1),
      "lights-2": from(t, FINISH, 0.2),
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
