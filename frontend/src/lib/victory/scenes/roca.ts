/** Roca: sunset in the pampa, his mate, and no hurry at all. */
import type { Scene } from "../types";
import { words } from "./roca.json";

export default {
  character: "roca",
  words,
  body: { left: { x: 206, y: 634 }, right: { x: 356, y: 556 }, lean: 2, brow: 11 },
  around: (t, view) => ({
    sun: { y: 440 },
    clouds: { x: -t * 14 },
    mill: { x: view.tall ? -238 : -view.wide * 0.36, y: 640, scale: view.tall ? 0.8 : 1 },
    blades: { turn: t * 60 },
    tree: { x: view.tall ? 300 : Math.min(view.wide * 0.43, 520), y: 690, scale: 0.95 },
  }),
} satisfies Scene;
