/** Maníaca: a comic's explosion, and her lit bomb: look what I've got. */
import { back, track, type Pose } from "../rig";
import type { Scene } from "../types";
import { words } from "./maniaca.json";

export default {
  character: "maniaca",
  words,
  body: {
    left: { x: 172, y: 548, hand: "one", turn: 68 },
    right: { x: 500, y: 474, hand: "open", turn: 24 },
    lean: 5,
    mouth: "laugh",
    brows: 12,
  },
  around: (t, view) => {
    const poses: Pose = { dots: { x: -((t * 26) % 58) } };
    ["far", "mid", "near"].forEach((name, i) => {
      const scale = track(t, [[0, 0.2], [0.24 + 0.05 * i, 1, back]]) * (view.tall ? 0.8 : 1); // prettier-ignore
      poses[`burst-${name}`] = { y: 420, turn: (i % 2 ? -1 : 1) * t * (7 + 3 * i), scale };
    });
    const spark = Math.floor(t * 18) % 2;
    return { ...poses, "spark-0": { show: spark === 0 }, "spark-1": { show: spark === 1 } };
  },
} satisfies Scene;
