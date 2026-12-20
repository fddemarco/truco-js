/**
 * Camera señas (experiment, `/lab/senas`): the official señas (Anexo C.2) read from a face
 * tracker (MediaPipe Face Landmarker: 52 ARKit-style blendshape scores, 0–1, and 478
 * landmarks). The detectors live in `detectors.ts`, what they read in `features.ts`.
 *
 * Here: the blendshapes' type, the mirror, and the SenaTracker: a seña counts once it is held
 * for `holdMs` (a blink is too short), and its duration is how long it is held, like the
 * wheel's.
 *
 * "Right" is the player's own right (C.1). Whether the tracker's left/right follows the player
 * or the mirrored image is not documented, so `mirror` swaps them (the lab has a toggle).
 *
 * Pure: no camera, no DOM.
 */
import type { Sena } from "$lib/avatar/avatar";
import { SENA_PRESS_MS } from "$lib/controls";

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

/** Thresholds of the blendshape signals (`detectors.ts`): tuned by hand in the lab. */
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

/** A seña made and released: what it was and how long it was held (clamped like the keys'). */
export interface SenaMade {
  sena: Sena;
  durationMs: number;
}

/**
 * A seña must be held this long to count, like a seña's key or button (SENA_PRESS_MS): a blink
 * lasts about 100–150 ms.
 */
export const HOLD_MS = SENA_PRESS_MS;

/**
 * Turns per-frame readings into señas: one starts once the same seña is on the face for
 * `holdMs`, and is reported when the face lets go of it (or changes to another).
 */
export class SenaTracker {
  private candidate: { sena: Sena; since: number } | null = null;
  /** The seña being held right now (past `holdMs`), shown live on the avatar. */
  holding: { sena: Sena; since: number } | null = null;

  private holdMs: number;

  constructor(holdMs = HOLD_MS) {
    this.holdMs = holdMs;
  }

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
