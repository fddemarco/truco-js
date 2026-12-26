/** Fanfarrón: his own theatre, his own bulbs, and his chest out. */
import { BEATS, glide, pop, rise } from "../build";
import type { Pose } from "../rig";
import type { Scene } from "../types";
import { words } from "./fanfarron.json";

export default {
  character: "fanfarron",
  words,
  body: { mouth: "laugh", brows: 9, elbows: 30, lean: -8, tilt: 3, nod: -6, lift: 8 },
  around: (t, view) => {
    const poses: Pose = {
      floor: { y: rise(t, 0, 200) },
      arch: view.tall ? { y: 270 + glide(t, 1, 1000), scale: 0.7 } : { y: glide(t, 1, 1100) },
      wedges: { y: 420, turn: t * 9, scale: pop(t, 3) },
    };
    // The bulbs, one by one along the arch, and then by turns.
    for (let i = 0; i < 33; i++) {
      const on = t >= BEATS[2] + i * 0.022;
      const turn = t < BEATS[3] + 0.4 || (Math.floor(t * 5) + i) % 2 === 0;
      poses[`bulb-${i}`] = { show: on && turn };
    }
    return poses;
  },
} satisfies Scene;
