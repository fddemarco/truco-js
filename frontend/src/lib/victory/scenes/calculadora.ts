/** Calculadora: a finger to her glasses, and a curve that only goes up. */
import { BEATS, FINISH, from, glide, rise } from "../build";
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
    const poses: Pose = { paper: { x: -t * 40, y: t * 22 + glide(t, 0, 1100) } };
    // The bars, one after another, and then the line that goes over them.
    for (let i = 0; i < 15; i++) {
      const top = 760 - 640 / (1 + Math.exp(-(-1168 + i * 165) / 190)) + 90;
      poses[`bar-${i}`] = { y: top + rise(t, 1, 960, i * 0.05) };
    }
    for (let i = 0; i < 60; i++) poses[`curve-${i}`] = from(t, 3, i * 0.008);
    const shine = track(t, [[BEATS[FINISH], 0.001], [BEATS[FINISH] + 0.16, 1, back], [BEATS[FINISH] + 0.5, 0.001]]); // prettier-ignore
    poses.glint = { x: 404, y: 232, turn: t * 90, scale: shine, show: shine > 0.01 };
    return poses;
  },
} satisfies Scene;
