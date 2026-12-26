/** Calculadora: a finger to her glasses, and a curve that only goes up. */
import { back, track, type Pose } from "../rig";
import type { Scene } from "../types";
import { words } from "./calculadora.json";

export default {
  character: "calculadora",
  words,
  body: {
    // On her side of the glasses, not to cover the eyes.
    left: { x: 212, y: 356, hand: "one", turn: 22 },
    right: { x: 330, y: 600 },
    lean: 3,
    mouth: "grin",
    brow: 15,
  },
  around: (t) => {
    const poses: Pose = { paper: { x: -t * 40, y: t * 22 } };
    for (let i = 0; i < 15; i++) {
      const top = 760 - 640 / (1 + Math.exp(-(-1168 + i * 165) / 190)) + 90;
      poses[`bar-${i}`] = { y: track(t, [[0, 960], [0.25 + i * 0.03, top, back]]) }; // prettier-ignore
    }
    return poses;
  },
} satisfies Scene;
