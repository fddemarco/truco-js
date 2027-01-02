/**
 * Signal detectors: from a frame's features to how far each gesture
 * is past its threshold (an activation: 0 at the neutral face, 1 at the threshold).
 *
 * - `blendshapes` (v0, the first lab version): one signal per gesture from a few blendshapes,
 *   with fixed thresholds.
 * - `geometry` (v1): the same for the gestures blendshapes read well; for wrinkling the nose,
 *   biting the lower lip and frowning, a sum of landmark and crop measurements (`features.ts`),
 *   each in spreads of the player's neutral face, combined with the blendshapes that move with
 *   them, minus the faces that move them too (a smile, an open mouth).
 * - `resting` (v2, the table's): v1, with every gesture measured from the player's own resting
 *   face, not only the three above. A resting face is learnt from the first two seconds, whatever
 *   it looks like, a signal held survives a reading or two that miss it (GAP_MS), and an open mouth
 *   is held longer to count, because talking opens it too.
 *
 * `Pipeline` runs one over the camera's frames: features, a rolling neutral face (the last few
 * seconds where no gesture was close to its threshold), smoothing, the strongest gesture, and
 * the SignalTracker.
 *
 * Pure: no camera, no DOM.
 */
import type { Signal } from "$lib/avatar/avatar";
import { DEFAULT_THRESHOLDS, HOLD_MS, quantile, SignalTracker } from "./face";
import { features, type FaceFrame, type Features, type View } from "./features";
import { boundGestures, GESTURES, signalFor, type Binding, type Gesture } from "./gestures";

export const DETECTORS = ["blendshapes", "geometry", "resting"] as const;
export type DetectorKind = (typeof DETECTORS)[number];

/** The player's neutral face: each feature's median and spread. */
export interface Baseline {
  median: Features;
  spread: Features;
}

const get = (f: Features, k: string) => f[k] ?? 0;
const avg = (f: Features, a: string, b: string) => (get(f, a) + get(f, b)) / 2;

/** The smallest spread a feature is measured in, so a still face doesn't divide by ~0. */
function spreadFloor(k: string): number {
  if (k.startsWith("g.")) return 0.004;
  if (k.startsWith("p.")) return 0.01;
  return 0.02;
}

/** How many neutral spreads `k` is from the neutral face, in direction `sign`, at least 0. */
function z(f: Features, base: Baseline | null, k: string, sign: 1 | -1): number {
  if (!base || f[k] === undefined || base.median[k] === undefined) return 0;
  const s = Math.max(base.spread[k] ?? 0, spreadFloor(k));
  return Math.max(0, (sign * (f[k] - base.median[k])) / s);
}

/** The median and spread (1.4826 x the median absolute deviation) of each feature. */
export function baselineOf(frames: Features[]): Baseline {
  const keys = new Set(frames.flatMap((f) => Object.keys(f)));
  const median: Features = {};
  const spread: Features = {};
  for (const k of keys) {
    const vs = frames.map((f) => f[k]).filter((v) => v !== undefined);
    const m = quantile(vs, 0.5);
    median[k] = m;
    spread[k] =
      1.4826 *
      quantile(
        vs.map((v) => Math.abs(v - m)),
        0.5,
      );
  }
  return { median, spread };
}

type Reading = (f: Features, base: Baseline | null) => number;

/** v0: blendshapes only (the official signals as in the first lab version, plus alternatives). */
const BLENDSHAPE_SIGNALS: Record<Gesture, Reading> = {
  signal_01: (f) =>
    (get(f, "browInnerUp") + Math.min(get(f, "browOuterUpLeft"), get(f, "browOuterUpRight"))) / 2,
  signal_02: (f) => get(f, "eyeBlinkRight") - get(f, "eyeBlinkLeft"),
  signal_03: (f) => get(f, "mouthRight") - get(f, "mouthLeft"),
  signal_04: (f) => get(f, "mouthLeft") - get(f, "mouthRight"),
  signal_05: (f) => get(f, "mouthRollLower") - get(f, "jawOpen"),
  signal_06: (f) => get(f, "mouthPucker"),
  signal_07: (f) => get(f, "jawOpen") - get(f, "mouthPucker") / 2,
  signal_12: (f) => avg(f, "noseSneerLeft", "noseSneerRight"),
  // Frown: both brows down, not raised in the middle.
  frown: (f) => avg(f, "browDownLeft", "browDownRight") - get(f, "browInnerUp") / 2,
  // Press the lips together (a thin line), not puckered.
  pressed_lips: (f) => avg(f, "mouthPressLeft", "mouthPressRight") - get(f, "mouthPucker") / 2,
  // Close both eyes (held: a blink is too short to count).
  closed_eyes: (f) => Math.min(get(f, "eyeBlinkLeft"), get(f, "eyeBlinkRight")),
};

const BLENDSHAPE_THRESHOLDS: Record<Gesture, number> = {
  ...DEFAULT_THRESHOLDS,
  frown: 0.35,
  pressed_lips: 0.35,
  closed_eyes: 0.6,
};

/** Signals in neutral spreads: a sum of the signs, minus the faces that fake them. */
const Z_THRESHOLD = 4;

/** v1: landmarks and crops for the gestures blendshapes miss. */
const GEOMETRY_SIGNALS: Partial<Record<Gesture, Reading>> = {
  // Wrinkle the nose: upper lip up to the nose, wings up, inner brows down, eyes narrowed,
  // creases on the bridge, the sneer blendshapes. A smile lifts the upper lip and narrows the
  // eyes too, so it counts against; so does an open mouth (the upper lip moves away).
  signal_12: (f, b) =>
    (z(f, b, "g.noseLip", -1) +
      z(f, b, "g.alaEye", -1) +
      z(f, b, "g.browEye", -1) / 2 +
      z(f, b, "g.eyeOpen", -1) / 2 +
      z(f, b, "p.noseCrease", 1) +
      z(f, b, "noseSneerLeft", 1) / 2 +
      z(f, b, "noseSneerRight", 1) / 2 +
      z(f, b, "mouthUpperUpLeft", 1) / 2 +
      z(f, b, "mouthUpperUpRight", 1) / 2) /
      2 -
    z(f, b, "mouthSmileLeft", 1) / 2 -
    z(f, b, "mouthSmileRight", 1) / 2 -
    z(f, b, "jawOpen", 1),
  // Bite the lower lip: its red thinner and less red, teeth showing, the lip pulled back and
  // rolled in, the mouth shorter. An open mouth or a smile also shows teeth, so they count
  // against.
  signal_05: (f, b) =>
    (z(f, b, "g.lowerLip", -1) +
      z(f, b, "g.mouthH", -1) / 2 +
      z(f, b, "p.lipRed", -1) +
      z(f, b, "p.teeth", 1) +
      z(f, b, "g.lowerLipBack", 1) / 2 +
      z(f, b, "mouthRollLower", 1) +
      z(f, b, "mouthUpperUpLeft", 1) / 4 +
      z(f, b, "mouthUpperUpRight", 1) / 4) /
      2 -
    z(f, b, "jawOpen", 1) -
    z(f, b, "mouthSmileLeft", 1) / 2 -
    z(f, b, "mouthSmileRight", 1) / 2,
  // Frown: brows down and together, by landmarks and blendshapes.
  frown: (f, b) =>
    (z(f, b, "g.browEye", -1) +
      z(f, b, "g.browGap", -1) +
      z(f, b, "browDownLeft", 1) +
      z(f, b, "browDownRight", 1)) /
      2 -
    z(f, b, "browInnerUp", 1),
};

/** v2: what the blendshapes say, less what they say of the player's resting face. */
const fromRest =
  (signal: Reading): Reading =>
  (f, base) =>
    signal(f, base) - (base ? signal(base.median, null) : 0);
const RESTING_SIGNALS = {
  ...(Object.fromEntries(GESTURES.map((g) => [g, fromRest(BLENDSHAPE_SIGNALS[g])])) as Record<
    Gesture,
    Reading
  >),
  ...GEOMETRY_SIGNALS,
};

/** v2: how long a signal held outlives readings that miss it. */
export const GAP_MS = 200;
/** v2: a syllable opens the mouth for about as long as HOLD_MS. */
const OPEN_MOUTH_MS = 350;
const holdOf = (signal: Signal) => (signal === "signal_07" ? OPEN_MOUTH_MS : HOLD_MS);

/** A signal detector's signal for each gesture. */
function signalsOf(kind: DetectorKind): Record<Gesture, Reading> {
  if (kind === "resting") return RESTING_SIGNALS;
  return kind === "geometry" ? { ...BLENDSHAPE_SIGNALS, ...GEOMETRY_SIGNALS } : BLENDSHAPE_SIGNALS;
}

function threshold(kind: DetectorKind, g: Gesture): number {
  return kind !== "blendshapes" && GEOMETRY_SIGNALS[g] ? Z_THRESHOLD : BLENDSHAPE_THRESHOLDS[g];
}

/** Each enabled gesture's activation for one frame. */
export function activations(
  kind: DetectorKind,
  f: Features,
  base: Baseline | null,
  enabled: readonly Gesture[],
): Partial<Record<Gesture, number>> {
  const out: Partial<Record<Gesture, number>> = {};
  const signals = signalsOf(kind);
  for (const g of enabled) out[g] = Math.max(0, signals[g](f, base) / threshold(kind, g));
  return out;
}

/** The gesture past its threshold the most, or none. */
export function strongest(act: Partial<Record<Gesture, number>>): Gesture | null {
  let best: Gesture | null = null;
  for (const g of GESTURES) {
    const a = act[g] ?? 0;
    if (a >= 1 && (!best || a > (act[best] ?? 0))) best = g;
  }
  return best;
}

/** A signal the pipeline saw made and released. */
export interface Made {
  signal: Signal;
  gesture: Gesture;
  durationMs: number;
  /** When the signal started counting (held past HOLD_MS) and ended. */
  from: number;
  to: number;
}

export interface Step {
  act: Partial<Record<Gesture, number>> | null;
  gesture: Gesture | null;
  holding: Signal | null;
  made: Made | null;
}

export interface PipelineOptions {
  binding: Binding;
  view: View;
  mirror?: boolean;
  /** Weight of the previous activations, 0 (none) to 1: an exponential moving average. */
  smooth?: number;
  holdMs?: number;
}

/** Frames kept for the rolling baseline, and how many it needs. */
const ROLLING_FRAMES = 150;
const ROLLING_MIN = 30;

/** One detector over a stream of frames, with a rolling neutral face. */
export class Pipeline {
  private smoothed: Partial<Record<Gesture, number>> = {};
  private tracker: SignalTracker;
  private rolling: Features[] = [];
  private rollingBase: Baseline | null = null;
  private sinceBase = 0;
  private holdingSince = 0;

  kind: DetectorKind;
  opts: PipelineOptions;

  constructor(kind: DetectorKind, opts: PipelineOptions) {
    this.kind = kind;
    this.opts = opts;
    this.tracker =
      kind === "resting"
        ? new SignalTracker(opts.holdMs ?? holdOf, GAP_MS)
        : new SignalTracker(opts.holdMs);
  }

  get enabled(): Gesture[] {
    return boundGestures(this.opts.binding);
  }

  push(frame: FaceFrame): Step {
    return this.pushFeatures(features(frame, this.opts.view, this.opts.mirror), frame.t);
  }

  /** A frame already measured (null without a face): a recorded one, or the camera's. */
  pushFeatures(f: Features | null, t: number): Step {
    if (!f) {
      const made = this.finish(this.tracker.update(null, t), t);
      if (!this.tracker.holding) this.smoothed = {};
      return { act: null, gesture: null, holding: this.tracker.holding?.signal ?? null, made };
    }
    const raw = activations(this.kind, f, this.rollingBase, this.enabled);
    const a = this.opts.smooth ?? 0;
    const act: Partial<Record<Gesture, number>> = {};
    for (const g of this.enabled) act[g] = a * (this.smoothed[g] ?? 0) + (1 - a) * (raw[g] ?? 0);
    this.smoothed = act;
    this.roll(f, act);
    const gesture = strongest(act);
    const signal = gesture ? signalFor(this.opts.binding, gesture) : null;
    const before = this.tracker.holding;
    const made = this.finish(this.tracker.update(signal, t), t);
    if (!before && this.tracker.holding) this.holdingSince = t;
    return { act, gesture, holding: this.tracker.holding?.signal ?? null, made };
  }

  private finish(done: { signal: Signal; durationMs: number } | null, t: number): Made | null {
    if (!done) return null;
    const gesture = this.opts.binding[done.signal] ?? done.signal;
    const made = { ...done, gesture, from: this.holdingSince, to: t };
    // A new hold may have started on this same frame.
    if (this.tracker.holding) this.holdingSince = t;
    return made;
  }

  private roll(f: Features, act: Partial<Record<Gesture, number>>) {
    // The first ones count whatever they look like: a face that rests with its brows up would
    // never be learnt otherwise.
    const learning = this.kind === "resting" && !this.rollingBase;
    if (!learning && Math.max(0, ...Object.values(act).map((v) => v ?? 0)) >= 0.5) return;
    this.rolling.push(f);
    if (this.rolling.length > ROLLING_FRAMES) this.rolling.shift();
    if (++this.sinceBase >= 15 && this.rolling.length >= ROLLING_MIN) {
      this.rollingBase = baselineOf(this.rolling);
      this.sinceBase = 0;
    }
  }

  reset() {
    this.tracker.reset();
    this.smoothed = {};
  }
}
