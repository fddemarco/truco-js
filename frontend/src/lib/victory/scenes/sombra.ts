/** Sombra: a dark room, the rain behind the blinds, and one light. He was there. */
import { AVATAR, BEATS, from, pop, rise } from "../build";
import { track, type Pose } from "../rig";
import type { Scene } from "../types";
import { words } from "./sombra.json";

export default {
  character: "sombra",
  words,
  body: { elbows: 10, lean: -3, nod: 12, look: { x: 0, y: 7 }, long: 0.9 },
  around: (t, view) => {
    // The room goes dark, and somebody turns on a lamp.
    const lit = t >= BEATS[AVATAR] + 0.12;
    const room = view.wide > 1400 ? 5 : 3.6;
    const dark = track(t, [[BEATS[3] - 0.1, room], [BEATS[3] + 0.4, 0.001]]); // prettier-ignore
    const lamp = 1.06 * pop(t, AVATAR, 0.12);
    const poses: Pose = {
      window: {
        x: view.tall ? 0 : -view.wide * 0.34,
        y: (view.tall ? -150 : 40) - rise(t, 0, 1300),
      },
      rain: { x: -((t * 150) % 46) * 0.2, y: (t * 700) % 46 },
      light: { x: 0, y: 470, scale: Math.max(0.04, lit ? lamp : dark) },
      // A hole that small is no hole.
      dark: { show: !lit && dark < 0.05 },
    };
    // The blinds come down.
    for (let i = 0; i < 13; i++) poses[`slat-${i}`] = from(t, 1, i * 0.05);
    return poses;
  },
} satisfies Scene;
