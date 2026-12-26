/** Sombra: a dark room, the rain behind the blinds, and one match. */
import { BEATS, FINISH, from, pop, rise } from "../build";
import { track, type Pose } from "../rig";
import type { Scene } from "../types";
import { words } from "./sombra.json";

export default {
  character: "sombra",
  words,
  body: { left: { x: 122, y: 500, hand: "pinch", turn: -14 }, right: { x: 352, y: 636 } },
  around: (t, view) => {
    const flicker = Math.floor(t * 11) % 2;
    const lit = t >= BEATS[FINISH];
    // The room goes dark, and in the dark somebody strikes a match.
    const room = view.wide > 1400 ? 5 : 3.6;
    const dark = track(t, [[BEATS[3] - 0.1, room], [BEATS[3] + 0.4, 0.001]]); // prettier-ignore
    const flame = 0.94 * pop(t, FINISH) + 0.018 * Math.sin(t * 21) + 0.02 * Math.sin(t * 13);
    const poses: Pose = {
      window: {
        x: view.tall ? 0 : -view.wide * 0.34,
        y: (view.tall ? -150 : 40) - rise(t, 0, 1300),
      },
      rain: { x: -((t * 150) % 46) * 0.2, y: (t * 700) % 46 },
      "flame-0": { show: lit && flicker === 0 },
      "flame-1": { show: lit && flicker === 1 },
      light: { x: -100, y: 524, scale: Math.max(0.04, lit ? flame : dark) },
      // A hole that small is no hole.
      dark: { show: !lit && dark < 0.05 },
    };
    // The blinds come down.
    for (let i = 0; i < 13; i++) poses[`slat-${i}`] = from(t, 1, i * 0.05);
    return poses;
  },
} satisfies Scene;
