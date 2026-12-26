/** Sombra: a dark room, the rain behind the blinds, and one match. */
import type { Scene } from "../types";
import { words } from "./sombra.json";

export default {
  character: "sombra",
  words,
  body: { left: { x: 122, y: 500, hand: "pinch", turn: -14 }, right: { x: 352, y: 636 } },
  around: (t, view) => {
    const flicker = Math.floor(t * 11) % 2;
    return {
      "flame-0": { show: flicker === 0 },
      "flame-1": { show: flicker === 1 },
      light: {
        x: -100,
        y: 524,
        scale: (view.tall ? 0.9 : 0.94) + 0.018 * Math.sin(t * 21) + 0.02 * Math.sin(t * 13),
      },
      window: { x: view.tall ? 0 : -view.wide * 0.34, y: view.tall ? -150 : 40 },
      rain: { x: -((t * 150) % 46) * 0.2, y: (t * 700) % 46 },
    };
  },
} satisfies Scene;
