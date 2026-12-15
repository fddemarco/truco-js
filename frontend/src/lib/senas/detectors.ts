/**
 * Seña detectors (experiment, `/lab/senas`): from a frame's features to how far each gesture
 * is past its threshold (an activation: 0 at the neutral face, 1 at the threshold).
 *
 * - `blendshapes` (v0, the first lab version): one signal per gesture from a few blendshapes,
 *   threshold halfway to the player's own gesture once calibrated.
 * - `geometry` (v1): the same for the gestures blendshapes read well; for wrinkling the nose,
 *   biting the lower lip and frowning, a sum of landmark and crop measurements (`features.ts`),
 *   each in standard deviations of the player's neutral face, combined with the blendshapes
 *   that move with them, minus the faces that move them too (a smile, an open mouth).
 * - `learned`: a softmax regression over every feature, trained on the player's recording
 *   (gestures, neutral faces and confounders), probability 0.5 at the threshold.
 *
 * A detector's state (calibration, model) is plain JSON. `Pipeline` runs one over frames, live
 * and on replayed traces alike: features, a neutral baseline (the fitted one, or a rolling one
 * while uncalibrated), smoothing, the strongest gesture, and the SenaTracker.
 *
 * Pure: no camera, no DOM.
 */
import { DEFAULT_THRESHOLDS, quantile, SenaTracker } from "./face.ts";
import { features, type FaceFrame, type Features, type View } from "./features.ts";
import { boundGestures, GESTURES, senaFor, type Binding, type Gesture } from "./gestures.ts";
import type { Sena } from "./ids.ts";
import { predict, train, type Example, type LogisticModel } from "./logistic.ts";

export const DETECTORS = ["blendshapes", "geometry", "learned"] as const;
export type DetectorKind = (typeof DETECTORS)[number];

/** The player's neutral face: each feature's median and spread. */
export interface Baseline {
  median: Features;
  spread: Features;
}

export interface DetectorState {
  kind: DetectorKind;
  neutral?: Baseline;
  /** Per gesture: the signal at the neutral face and the threshold (signal detectors). */
  thresholds?: Partial<Record<Gesture, { base: number; at: number }>>;
  model?: LogisticModel;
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

type Signal = (f: Features, base: Baseline | null) => number;

/** v0: blendshapes only (the official señas as in the first lab version, plus alternatives). */
const BLENDSHAPE_SIGNALS: Record<Gesture, Signal> = {
  sena_01: (f) =>
    (get(f, "browInnerUp") + Math.min(get(f, "browOuterUpLeft"), get(f, "browOuterUpRight"))) / 2,
  sena_02: (f) => get(f, "eyeBlinkRight") - get(f, "eyeBlinkLeft"),
  sena_03: (f) => get(f, "mouthRight") - get(f, "mouthLeft"),
  sena_04: (f) => get(f, "mouthLeft") - get(f, "mouthRight"),
  sena_05: (f) => get(f, "mouthRollLower") - get(f, "jawOpen"),
  sena_06: (f) => get(f, "mouthPucker"),
  sena_07: (f) => get(f, "jawOpen") - get(f, "mouthPucker") / 2,
  sena_12: (f) => avg(f, "noseSneerLeft", "noseSneerRight"),
  // Frown: both brows down, not raised in the middle.
  ceno: (f) => avg(f, "browDownLeft", "browDownRight") - get(f, "browInnerUp") / 2,
  // Puff the cheeks.
  cachetes: (f) => get(f, "cheekPuff"),
  // Press the lips together (a thin line), not puckered.
  labios_apretados: (f) => avg(f, "mouthPressLeft", "mouthPressRight") - get(f, "mouthPucker") / 2,
  // Close both eyes (held: a blink is too short to count).
  ojos_cerrados: (f) => Math.min(get(f, "eyeBlinkLeft"), get(f, "eyeBlinkRight")),
};

const BLENDSHAPE_THRESHOLDS: Record<Gesture, number> = {
  ...DEFAULT_THRESHOLDS,
  ceno: 0.35,
  cachetes: 0.3,
  labios_apretados: 0.35,
  ojos_cerrados: 0.6,
};

/** Signals in neutral spreads: a sum of the signs, minus the faces that fake them. */
const Z_THRESHOLD = 4;

/** v1: landmarks and crops for the gestures blendshapes miss. */
const GEOMETRY_SIGNALS: Partial<Record<Gesture, Signal>> = {
  // Wrinkle the nose: upper lip up to the nose, wings up, inner brows down, eyes narrowed,
  // creases on the bridge, the sneer blendshapes. A smile lifts the upper lip and narrows the
  // eyes too, so it counts against; so does an open mouth (the upper lip moves away).
  sena_12: (f, b) =>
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
  sena_05: (f, b) =>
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
  ceno: (f, b) =>
    (z(f, b, "g.browEye", -1) +
      z(f, b, "g.browGap", -1) +
      z(f, b, "browDownLeft", 1) +
      z(f, b, "browDownRight", 1)) /
      2 -
    z(f, b, "browInnerUp", 1),
};

/** A signal detector's signal for each gesture. */
function signalsOf(kind: DetectorKind): Record<Gesture, Signal> {
  return kind === "geometry" ? { ...BLENDSHAPE_SIGNALS, ...GEOMETRY_SIGNALS } : BLENDSHAPE_SIGNALS;
}

function defaultThreshold(kind: DetectorKind, g: Gesture) {
  if (kind === "geometry" && GEOMETRY_SIGNALS[g]) return { base: 0, at: Z_THRESHOLD };
  return { base: 0, at: BLENDSHAPE_THRESHOLDS[g] };
}

/** Each enabled gesture's activation for one frame. */
export function activations(
  state: DetectorState,
  f: Features,
  base: Baseline | null,
  enabled: readonly Gesture[],
): Partial<Record<Gesture, number>> {
  const out: Partial<Record<Gesture, number>> = {};
  if (state.kind === "learned") {
    if (!state.model) return out;
    const p = predict(state.model, f);
    for (const g of enabled) out[g] = (p[g] ?? 0) / 0.5;
    return out;
  }
  const signals = signalsOf(state.kind);
  for (const g of enabled) {
    const { base: b0, at } = state.thresholds?.[g] ?? defaultThreshold(state.kind, g);
    out[g] = Math.max(0, (signals[g](f, base) - b0) / (at - b0));
  }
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

/** Frames a detector is fitted on: features with what the player was asked to do. */
export interface LabelledFeatures {
  f: Features;
  /** A gesture, "neutral", or a confounder (any other string). */
  label: string;
}

/**
 * Fit a detector to a player's recording. Signal detectors: the neutral level is the median
 * signal on neutral frames, the peak a high quantile on the gesture's frames, and the threshold
 * halfway between them but above almost every neutral frame. The learned detector trains on
 * every frame: each gesture a class, neutral and confounders the class "none".
 */
export function fit(
  kind: DetectorKind,
  frames: LabelledFeatures[],
  gestures: readonly Gesture[],
): DetectorState {
  const neutralFrames = frames.filter((x) => x.label === "neutral").map((x) => x.f);
  const neutral = neutralFrames.length ? baselineOf(neutralFrames) : undefined;
  if (kind === "learned") {
    const examples: Example[] = frames.map((x) => ({
      x: x.f,
      y: (gestures as readonly string[]).includes(x.label) ? x.label : "none",
    }));
    // Every other frame at most 2000: neighbouring frames are nearly the same.
    const step = Math.max(1, Math.ceil(examples.length / 2000));
    const sample = examples.filter((_, i) => i % step === 0);
    const model = train(sample, {
      classes: [...gestures, "none"],
      center: neutral?.median,
      iterations: 200,
    });
    return { kind, neutral, model };
  }
  const signals = signalsOf(kind);
  const thresholds: DetectorState["thresholds"] = {};
  const base = neutral ?? null;
  for (const g of gestures) {
    const own = frames.filter((x) => x.label === g).map((x) => signals[g](x.f, base));
    const calm = neutralFrames.map((f) => signals[g](f, base));
    if (!own.length || !calm.length) continue;
    const lo = quantile(calm, 0.5);
    const hi = quantile(own, 0.8);
    const margin = kind === "geometry" && GEOMETRY_SIGNALS[g] ? 1 : 0.05;
    if (hi > lo + margin) {
      const at = Math.max(lo + (hi - lo) / 2, quantile(calm, 0.98) + margin / 2);
      thresholds[g] = { base: lo, at: Math.min(at, hi) };
    }
  }
  return { kind, neutral, thresholds };
}

/** A seña the pipeline saw made and released. */
export interface Made {
  sena: Sena;
  gesture: Gesture;
  durationMs: number;
  /** When the seña started counting (held past HOLD_MS) and ended. */
  from: number;
  to: number;
}

export interface Step {
  act: Partial<Record<Gesture, number>> | null;
  gesture: Gesture | null;
  holding: Sena | null;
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

/**
 * One detector over a stream of frames. Without a fitted neutral face it keeps a rolling one:
 * the frames of the last few seconds where no gesture was close to its threshold.
 */
export class Pipeline {
  private smoothed: Partial<Record<Gesture, number>> = {};
  private tracker: SenaTracker;
  private rolling: Features[] = [];
  private rollingBase: Baseline | null = null;
  private sinceBase = 0;
  private holdingSince = 0;

  state: DetectorState;
  opts: PipelineOptions;

  constructor(state: DetectorState, opts: PipelineOptions) {
    this.state = state;
    this.opts = opts;
    this.tracker = new SenaTracker(opts.holdMs);
  }

  get enabled(): Gesture[] {
    return boundGestures(this.opts.binding);
  }

  private baseline(): Baseline | null {
    return this.state.neutral ?? this.rollingBase;
  }

  push(frame: FaceFrame): Step {
    return this.pushFeatures(frame.t, features(frame, this.opts.view, this.opts.mirror));
  }

  /** The same with the frame's features computed already (replays compute them once). */
  pushFeatures(t: number, f: Features | null): Step {
    const frame = { t };
    if (!f) {
      this.smoothed = {};
      const made = this.finish(this.tracker.update(null, frame.t), frame.t);
      return { act: null, gesture: null, holding: null, made };
    }
    const raw = activations(this.state, f, this.baseline(), this.enabled);
    const a = this.opts.smooth ?? 0;
    const act: Partial<Record<Gesture, number>> = {};
    for (const g of this.enabled) act[g] = a * (this.smoothed[g] ?? 0) + (1 - a) * (raw[g] ?? 0);
    this.smoothed = act;
    if (!this.state.neutral) this.roll(f, act);
    const gesture = strongest(act);
    const sena = gesture ? senaFor(this.opts.binding, gesture) : null;
    const before = this.tracker.holding;
    const made = this.finish(this.tracker.update(sena, frame.t), frame.t);
    if (!before && this.tracker.holding) this.holdingSince = frame.t;
    return { act, gesture, holding: this.tracker.holding?.sena ?? null, made };
  }

  private finish(done: { sena: Sena; durationMs: number } | null, t: number): Made | null {
    if (!done) return null;
    const gesture = this.opts.binding[done.sena] ?? done.sena;
    const made = { ...done, gesture, from: this.holdingSince, to: t };
    // A new hold may have started on this same frame.
    if (this.tracker.holding) this.holdingSince = t;
    return made;
  }

  private roll(f: Features, act: Partial<Record<Gesture, number>>) {
    if (Math.max(0, ...Object.values(act).map((v) => v ?? 0)) >= 0.5) return;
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
