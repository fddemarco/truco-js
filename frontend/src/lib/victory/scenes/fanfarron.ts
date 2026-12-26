/** Fanfarrón: his own theatre, his own bulbs, and open arms for his public. */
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
    const lit = Math.floor(t * 7) % 2;
    return {
      wedges: { y: 420, turn: t * 9 },
      arch: view.tall ? { y: 270, scale: 0.7 } : {},
      "lit-0": { show: lit === 0 },
      "dim-0": { show: lit !== 0 },
      "lit-1": { show: lit === 1 },
      "dim-1": { show: lit !== 1 },
    };
  },
} satisfies Scene;
