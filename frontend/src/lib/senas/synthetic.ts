/**
 * Synthetic camera frames for the seña tests: a sequence of faces where each gesture moves the
 * blendshapes and landmarks it should, plus noise. Not a model of real faces: it checks the
 * plumbing, never which detector is better.
 */
import type { Blendshapes } from "./face";
import { LM, type FaceFrame, type View } from "./features";
import type { Gesture } from "./gestures";

/** What a synthetic face is doing: a gesture, nothing, or a face that is no seña. */
export type Target = Gesture | "neutral" | "sonrisa" | "hablar";

/** What each target does to the blendshapes, on top of a resting face. */
const FACES: Partial<Record<Target, Blendshapes>> = {
  sena_01: { browInnerUp: 0.7, browOuterUpLeft: 0.6, browOuterUpRight: 0.6 },
  sena_02: { eyeBlinkRight: 0.85 },
  sena_03: { mouthRight: 0.5 },
  sena_04: { mouthLeft: 0.5 },
  // Like a real bite: rolled lower lip barely moves (the reason it fails).
  sena_05: { mouthRollLower: 0.12, mouthUpperUpLeft: 0.1, mouthUpperUpRight: 0.1 },
  sena_06: { mouthPucker: 0.8 },
  sena_07: { jawOpen: 0.4 },
  // Like a real nose wrinkle: the sneer scores barely move.
  sena_12: { noseSneerLeft: 0.12, noseSneerRight: 0.12, browDownLeft: 0.2, browDownRight: 0.2 },
  ceno: { browDownLeft: 0.6, browDownRight: 0.6 },
  cachetes: { cheekPuff: 0.6 },
  labios_apretados: { mouthPressLeft: 0.6, mouthPressRight: 0.6 },
  ojos_cerrados: { eyeBlinkLeft: 0.9, eyeBlinkRight: 0.9 },
  sonrisa: { mouthSmileLeft: 0.7, mouthSmileRight: 0.7, cheekSquintLeft: 0.4 },
  hablar: { jawOpen: 0.35 },
};

/** Landmark moves (face units, y down) for the gestures the landmarks see. */
const MOVES: Partial<Record<Target, [number, number][]>> = {
  // Upper lip and wings up toward the eyes.
  sena_12: [
    [LM.lipTop, -0.04],
    [LM.alaR, -0.03],
    [LM.alaL, -0.03],
    [LM.browInnerR, 0.02],
    [LM.browInnerL, 0.02],
  ],
  // Lower lip's red thinner (its bottom up).
  sena_05: [[LM.lipBottom, -0.05]],
};

/** A resting face: 478 landmarks, the ones features read placed like a face. */
function restingLandmarks(): number[] {
  const lm = new Array(478 * 3).fill(0.5);
  const put = (i: number, x: number, y: number) => {
    lm[i * 3] = x;
    lm[i * 3 + 1] = y;
    lm[i * 3 + 2] = 0;
  };
  // Eyes 0.2 apart (image units on a square view), mouth below.
  put(LM.eyeOuterR, 0.4, 0.4);
  put(LM.eyeOuterL, 0.6, 0.4);
  put(LM.eyeInnerR, 0.46, 0.4);
  put(LM.eyeInnerL, 0.54, 0.4);
  put(LM.lidUpR, 0.43, 0.39);
  put(LM.lidLowR, 0.43, 0.41);
  put(LM.lidUpL, 0.57, 0.39);
  put(LM.lidLowL, 0.57, 0.41);
  put(LM.browInnerR, 0.46, 0.36);
  put(LM.browInnerL, 0.54, 0.36);
  put(LM.noseBridge, 0.5, 0.4);
  put(LM.noseTip, 0.5, 0.5);
  put(LM.subnasale, 0.5, 0.52);
  put(LM.alaR, 0.47, 0.5);
  put(LM.alaL, 0.53, 0.5);
  put(LM.lipTop, 0.5, 0.56);
  put(LM.lipUpperInner, 0.5, 0.575);
  put(LM.lipLowerInner, 0.5, 0.58);
  put(LM.lipBottom, 0.5, 0.6);
  put(LM.cornerR, 0.45, 0.58);
  put(LM.cornerL, 0.55, 0.58);
  put(LM.chin, 0.5, 0.68);
  return lm;
}

/** A small seeded RNG, so a synthetic trace is the same every time. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/** A shown face: what it does, from when to when (ms). */
export interface Shown {
  target: Target;
  from: number;
  to: number;
}

/**
 * Frames of a session: each gesture after 2 s of neutral face, held 3 s, `reps` times, then a
 * smile and talking. `strength` scales every gesture (0.5: a timid player).
 */
export function syntheticSession(
  opts: { gestures?: readonly Gesture[]; reps?: number; seed?: number; strength?: number } = {},
): { view: View; frames: FaceFrame[]; shown: Shown[] } {
  const steps: [Target, number][] = [];
  for (let r = 0; r < (opts.reps ?? 1); r++)
    for (const g of opts.gestures ?? []) steps.push(["neutral", 2000], [g, 3000]);
  steps.push(["sonrisa", 3000], ["hablar", 3000], ["neutral", 2000]);
  const rand = rng(opts.seed ?? 7);
  const noise = (a: number) => (rand() - 0.5) * 2 * a;
  const strength = opts.strength ?? 1;
  const dt = 1000 / 30;
  const rest = restingLandmarks();
  const names = [
    ...new Set(Object.values(FACES).flatMap((b) => Object.keys(b!))),
    "eyeBlinkLeft",
    "eyeBlinkRight",
    "jawOpen",
  ].sort();
  const shown: Shown[] = [];
  const frames: FaceFrame[] = [];
  let t = 0;
  for (const [target, ms] of steps) {
    shown.push({ target, from: t, to: t + ms });
    const end = t + ms;
    for (; t < end; t += dt) {
      // The player reaches the face over 300 ms.
      const k = strength * Math.min(1, (t - (end - ms)) / 300);
      const bs: Blendshapes = {};
      for (const n of names) bs[n] = Math.max(0, 0.03 + noise(0.03));
      for (const [n, v] of Object.entries(FACES[target] ?? {}))
        bs[n] = Math.max(0, v * k + noise(0.04));
      const lm = rest.map((v) => v + noise(0.0005));
      for (const [i, dy] of MOVES[target] ?? []) lm[i * 3 + 1] += dy * 0.2 * k;
      frames.push({ t, bs, lm });
    }
  }
  return { view: { w: 640, h: 640 }, frames, shown };
}
