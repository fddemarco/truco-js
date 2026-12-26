/** Voltio: an old arcade's night, and both fingers at you. */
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
    const poses: Pose = { sun: { y: 330 } };
    for (let i = 0; i < 9; i++) {
      const deep = (i + ((t * 2.4) % 1)) / 9;
      poses[`row-${i}`] = { y: 562 + 400 * deep ** 2.4, scale: [1, 0.4 + 2 * deep] };
    }
    return poses;
  },
} satisfies Scene;
