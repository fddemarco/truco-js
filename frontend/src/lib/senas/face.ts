/**
 * Camera señas (experiment, `/lab/senas`): the official señas (Anexo C.2) read from a face
 * tracker's blendshape scores (MediaPipe Face Landmarker: 52 ARKit-style scores, 0–1).
 *
 * Each seña has one signal, a number computed from a few blendshapes. A signal fires when it
 * passes its threshold: a default, or, after calibration, halfway between the player's neutral
 * face and their own seña. A seña counts once it is held for `holdMs` (a blink is too short),
 * and its duration is how long it is held, like the wheel's.
 *
 * "Right" is the player's own right (C.1). Whether the tracker's left/right follows the player
 * or the mirrored image is not documented, so `mirror` swaps them (the lab has a toggle).
 *
 * Pure: no camera, no DOM.
 */
import { SENAS, type Sena } from "$lib/avatar/avatar";

export type Blendshapes = Record<string, number>;

const get = (b: Blendshapes, name: string) => b[name] ?? 0;

/** Swap every Left/Right pair, for a tracker that names sides from the image. */
export function mirrored(b: Blendshapes): Blendshapes {
  const out: Blendshapes = {};
  for (const [name, v] of Object.entries(b)) {
    const swapped = name.endsWith("Left")
      ? name.slice(0, -4) + "Right"
      : name.endsWith("Right")
        ? name.slice(0, -5) + "Left"
        : name;
    out[swapped] = v;
  }
  return out;
}

/**
 * One signal per seña. The asymmetric ones subtract the other side, so a blink (both eyes) or
 * a smile (both corners) doesn't count as a wink or a corner moved aside.
 */
export const SIGNALS: Record<Sena, (b: Blendshapes) => number> = {
  // 01 Ancho de espadas: raise both eyebrows.
  sena_01: (b) =>
    (get(b, "browInnerUp") + Math.min(get(b, "browOuterUpLeft"), get(b, "browOuterUpRight"))) / 2,
  // 02 Ancho de bastos: wink the right eye.
  sena_02: (b) => get(b, "eyeBlinkRight") - get(b, "eyeBlinkLeft"),
  // 03 Siete bravo: mouth corner to the right.
  sena_03: (b) => get(b, "mouthRight") - get(b, "mouthLeft"),
  // 04 Siete de oros: mouth corner to the left.
  sena_04: (b) => get(b, "mouthLeft") - get(b, "mouthRight"),
  // 05 Un tres: bite the lower lip. No blendshape for it: the lower lip rolled in is the closest.
  sena_05: (b) => get(b, "mouthRollLower") - get(b, "jawOpen"),
  // 06 Un dos: pucker the lips forward (kiss).
  sena_06: (b) => get(b, "mouthPucker"),
  // 07 Ancho falso: open the mouth slightly. A pucker opens the jaw a little too.
  sena_07: (b) => get(b, "jawOpen") - get(b, "mouthPucker") / 2,
  // 12 Buen envido: wrinkle the nose.
  sena_12: (b) => (get(b, "noseSneerLeft") + get(b, "noseSneerRight")) / 2,
};

/** Thresholds before calibration: guesses to be tuned in the lab. */
export const DEFAULT_THRESHOLDS: Record<Sena, number> = {
  sena_01: 0.45,
  sena_02: 0.4,
  sena_03: 0.3,
  sena_04: 0.3,
  sena_05: 0.35,
  sena_06: 0.5,
  sena_07: 0.25,
  sena_12: 0.35,
};

/** Per-player calibration: each signal on the neutral face and while making the seña. */
export interface Calibration {
  neutral: Partial<Record<Sena, number>>;
  peak: Partial<Record<Sena, number>>;
}

export function signals(b: Blendshapes, mirror = false): Record<Sena, number> {
  const shapes = mirror ? mirrored(b) : b;
  return Object.fromEntries(SENAS.map((s) => [s, SIGNALS[s](shapes)])) as Record<Sena, number>;
}

/** The signal's neutral level and threshold: halfway to the player's own seña once calibrated. */
export function threshold(sena: Sena, cal?: Calibration): { base: number; at: number } {
  const neutral = cal?.neutral[sena];
  const peak = cal?.peak[sena];
  if (neutral !== undefined && peak !== undefined && peak > neutral + 0.05) {
    return { base: neutral, at: neutral + (peak - neutral) / 2 };
  }
  return { base: 0, at: DEFAULT_THRESHOLDS[sena] };
}

/**
 * How far each seña is past its threshold: 0 at the neutral level, 1 at the threshold. The
 * seña on the face is the highest one at 1 or more, or none.
 */
export function activations(
  b: Blendshapes,
  opts: { mirror?: boolean; calibration?: Calibration; enabled?: readonly Sena[] } = {},
): Record<Sena, number> {
  const s = signals(b, opts.mirror);
  const out = {} as Record<Sena, number>;
  for (const sena of SENAS) {
    const { base, at } = threshold(sena, opts.calibration);
    const on = !opts.enabled || opts.enabled.includes(sena);
    out[sena] = on ? Math.max(0, (s[sena] - base) / (at - base)) : 0;
  }
  return out;
}

export function strongest(act: Record<Sena, number>): Sena | null {
  let best: Sena | null = null;
  for (const sena of SENAS) if (act[sena] >= 1 && (!best || act[sena] > act[best])) best = sena;
  return best;
}

/** A seña made and released: what it was and how long it was held (clamped like the keys'). */
export interface SenaMade {
  sena: Sena;
  durationMs: number;
}

/** A seña must be held this long to count: a blink lasts about 100–150 ms. */
export const HOLD_MS = 250;

/**
 * Turns per-frame readings into señas: one starts once the same seña is on the face for
 * `holdMs`, and is reported when the face lets go of it (or changes to another).
 */
export class SenaTracker {
  private candidate: { sena: Sena; since: number } | null = null;
  /** The seña being held right now (past `holdMs`), shown live on the avatar. */
  holding: { sena: Sena; since: number } | null = null;

  constructor(private holdMs = HOLD_MS) {}

  /** Feed one frame's reading; returns a seña when one just ended. */
  update(sena: Sena | null, at: number): SenaMade | null {
    let made: SenaMade | null = null;
    if (this.holding && this.holding.sena !== sena) {
      made = {
        sena: this.holding.sena,
        durationMs: Math.min(5000, Math.max(150, at - this.holding.since)),
      };
      this.holding = null;
    }
    if (!sena) {
      this.candidate = null;
      return made;
    }
    if (this.holding) return made;
    if (!this.candidate || this.candidate.sena !== sena) this.candidate = { sena, since: at };
    if (at - this.candidate.since >= this.holdMs) {
      this.holding = this.candidate;
      this.candidate = null;
    }
    return made;
  }

  reset() {
    this.candidate = null;
    this.holding = null;
  }
}

/** The value below which a share `q` of the values fall (q = 0.5 is the median). */
export function quantile(values: number[], q: number): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))))];
}

/**
 * A calibration from a few seconds of the neutral face and of each seña: the neutral level is
 * the median of the neutral frames, the peak a high quantile of the seña's frames (the player
 * takes a moment to make it, so the early frames are low).
 */
export function calibrate(
  neutralFrames: Blendshapes[],
  senaFrames: Partial<Record<Sena, Blendshapes[]>>,
  mirror = false,
): Calibration {
  const cal: Calibration = { neutral: {}, peak: {} };
  const neutral = neutralFrames.map((b) => signals(b, mirror));
  for (const sena of SENAS) {
    if (neutral.length)
      cal.neutral[sena] = quantile(
        neutral.map((s) => s[sena]),
        0.5,
      );
    const frames = senaFrames[sena];
    if (frames?.length)
      cal.peak[sena] = quantile(
        frames.map((b) => signals(b, mirror)[sena]),
        0.8,
      );
  }
  return cal;
}
