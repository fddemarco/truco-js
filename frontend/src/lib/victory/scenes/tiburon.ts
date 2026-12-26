/** Tiburón: up to his waist in the sea, before a red sun. He comes from the horizon. */
import { glide, rise } from "../build";
import type { Scene } from "../types";
import { words } from "./tiburon.json";

export default {
  character: "tiburon",
  words,
  body: { lean: 6, tilt: -2, nod: -6, look: { x: -9, y: 0 }, chest: 10 },
  horizon: 620,
  around: (t, view) => ({
    "sea-far": { x: (t * 34) % 180, y: rise(t, 0, 500) },
    "sea-mid": { x: -((t * 56) % 180), y: rise(t, 1, 420) },
    "sea-near": { x: (t * 90) % 180, y: rise(t, 2, 320) },
    sun: { y: (view.tall ? 330 : 372) + glide(t, 3, 1000) },
    clouds: { x: glide(t, 3, view.wide + 900) - t * 14 },
  }),
} satisfies Scene;
