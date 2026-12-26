/** Novato: the spotlight is on him, and so is the confetti. It can't be. */
import type { Pose } from "../rig";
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
    const poses: Pose = { spot: { y: 520, scale: 1.2 }, pool: { y: 838 } };
    for (let i = 0; i < 24; i++) {
      // To his sides: never over his face.
      const side = i % 2 ? 1 : -1;
      const x = side * (190 + ((i * 97) % Math.max(100, view.wide / 2 - 190)));
      const y = view.top - 60 + ((i * 211) % 700) + t * (330 + ((i * 41) % 160));
      const turn = i * 40 + t * (120 + ((i * 31) % 160));
      poses[`paper-${i}`] = { x, y, turn, scale: [1.5, 1.5 * Math.cos(t * 6 + i)] };
    }
    return poses;
  },
} satisfies Scene;
