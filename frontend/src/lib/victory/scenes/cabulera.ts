/** Cabulera: a wheel of fortune, and her coin, with a clover on both sides. */
import type { Scene } from "../types";
import { words } from "./cabulera.json";

export default {
  character: "cabulera",
  words,
  body: {
    left: { x: 92, y: 402, hand: "open", turn: -22 },
    right: { x: 462, y: 432, hand: "pinch", turn: 8 },
    lean: -5,
    eyes: "shut",
    mouth: "laugh",
  },
  around: (t, view) => {
    const scale = view.tall ? 0.74 : 0.92;
    return {
      moon: { x: view.tall ? -226 : -view.wide * 0.4, y: view.tall ? -60 : 150, turn: 12 },
      wheel: { y: 330, scale, turn: t * 24 },
      pointer: { y: 330 - 520 * scale },
    };
  },
} satisfies Scene;
