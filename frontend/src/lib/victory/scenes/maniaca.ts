/** Maníaca: a comic's explosion, and her lit bomb: look what I've got. */
import { BEATS, FINISH, glide, pop } from "../build";
import type { Pose } from "../rig";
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
    const poses: Pose = { dots: { x: -((t * 26) % 58), y: glide(t, 0, 1000) } };
    ["far", "mid", "near"].forEach((name, i) => {
      const scale = pop(t, i + 1) * (view.tall ? 0.8 : 1);
      poses[`burst-${name}`] = { y: 420, turn: (i % 2 ? -1 : 1) * t * (4 + 2 * i), scale };
    });
    // She lights it when everything else is there.
    const lit = t >= BEATS[FINISH];
    const spark = Math.floor(t * 18) % 2;
    poses["spark-0"] = { show: lit && spark === 0 };
    poses["spark-1"] = { show: lit && spark === 1 };
    return poses;
  },
} satisfies Scene;
