/** Fanfarrón: his own theatre, his own bulbs, and open arms for his public. */
import { BEATS, FINISH, from, glide, pop, rise } from "../build";
import type { Pose } from "../rig";
import type { Scene } from "../types";
import { words } from "./fanfarron.json";

export default {
  character: "fanfarron",
  words,
  body: {
    left: { x: 80, y: 446, hand: "open", turn: -48 },
    right: { x: 462, y: 446, hand: "open", turn: 48 },
    lean: -5,
    mouth: "laugh",
    brows: 9,
  },
  around: (t, view) => {
    const poses: Pose = {
      floor: { y: rise(t, 0, 200) },
      arch: view.tall ? { y: 270 + glide(t, 1, 1000), scale: 0.7 } : { y: glide(t, 1, 1100) },
      wedges: { y: 420, turn: t * 9, scale: pop(t, 3) },
      // He comes without his hat, and it finds him.
      hat: { y: -glide(t, FINISH, 1100, 0.22), ...from(t, FINISH) },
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
