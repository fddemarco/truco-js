/** Novato: the spotlight is on him, and so is the confetti. It can't be. */
import { BEATS, FINISH, pop } from "../build";
import { back, track, type Pose } from "../rig";
import type { Scene } from "../types";
import { words } from "./novato.json";

export default {
  character: "novato",
  words,
  body: {
    left: { x: 154, y: 414, hand: "open", turn: 8 },
    right: { x: 390, y: 414, hand: "open", turn: -8 },
    eyes: "wide",
    mouth: "gape",
    brows: 15,
  },
  around: (t, view) => {
    // The light looks for somebody: here, there, and it stops where he will be.
    const side = view.tall ? 190 : 420;
    const x = track(t, [[BEATS[1], -side], [BEATS[2] - 0.05, side], [BEATS[2] + 0.1, side], [BEATS[3] + 0.15, 0, back]]); // prettier-ignore
    const scale = Math.max(0.001, 1.2 * pop(t, 0));
    const poses: Pose = { spot: { x, y: 520, scale }, pool: { x, y: 838, scale: pop(t, 0) } };
    const party = Math.max(0, t - BEATS[FINISH]);
    for (let i = 0; i < 24; i++) {
      // To his sides: never over his face.
      const way = i % 2 ? 1 : -1;
      const out = way * (190 + ((i * 97) % Math.max(100, view.wide / 2 - 190)));
      const y = view.top - 60 - ((i * 211) % 500) + party * (520 + ((i * 41) % 200));
      const turn = i * 40 + t * (120 + ((i * 31) % 160));
      poses[`paper-${i}`] = { x: out, y, turn, scale: [1.5, 1.5 * Math.cos(t * 6 + i)] };
    }
    return poses;
  },
} satisfies Scene;
