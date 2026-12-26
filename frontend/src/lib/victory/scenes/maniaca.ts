/** Maníaca: a comic's explosion, and one more, with a jump. */
import { beats, glide, pop } from "../build";
import type { Pose } from "../rig";
import type { Scene } from "../types";
import { words } from "./maniaca.json";

export default {
  character: "maniaca",
  words,
  body: { mouth: "laugh", brows: 12, elbows: 26, lean: 9, tilt: -4, hop: 60 },
  around: (t, view) => {
    const poses: Pose = { dots: { x: -((t * 26) % 58), y: glide(t, 0, 1000) } };
    ["far", "mid", "near"].forEach((name, i) => {
      const scale = pop(t, i + 1) * (view.tall ? 0.8 : 1) * (1 + (0.06 + 0.05 * i) * beats(t));
      poses[`burst-${name}`] = { y: 420, turn: (i % 2 ? -1 : 1) * t * (4 + 2 * i), scale };
    });
    return poses;
  },
} satisfies Scene;
