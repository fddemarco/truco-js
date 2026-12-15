/**
 * What the camera looks for (experiment, `/lab/senas`). A gesture is a face the camera reads;
 * each seña is bound to one gesture. By default that is the official one (Anexo C.2), but the
 * camera may accept an easier face for a seña it reads badly (biting the lower lip, wrinkling
 * the nose): the gesture is only input, like the wheel, and the table still shows the official
 * seña on the player's avatar.
 *
 * Also the recording script: a labelled session of gestures, neutral faces and confounders
 * (faces a player makes at a table that are no seña) that traces are measured on.
 *
 * Pure: no camera, no DOM.
 */
import { SENAS, type Sena } from "./ids.ts";

/** Easier faces the camera may accept instead of an official seña. */
export const ALTERNATIVES = ["ceno", "cachetes", "labios_apretados", "ojos_cerrados"] as const;
export type Alternative = (typeof ALTERNATIVES)[number];

/** A gesture: an official seña's face (its seña id) or an alternative. */
export type Gesture = Sena | Alternative;
export const GESTURES: readonly Gesture[] = [...SENAS, ...ALTERNATIVES];

/** Faces that are no seña: a detector must stay quiet through them. */
export const CONFOUNDERS = ["sonrisa", "hablar", "girar", "parpadear", "asentir"] as const;
export type Confounder = (typeof CONFOUNDERS)[number];

/** What a moment of a recording is labelled with. */
export type Target = Gesture | Confounder | "neutral";

export const isSena = (g: string): g is Sena => (SENAS as readonly string[]).includes(g);
export const isGesture = (g: string): g is Gesture => (GESTURES as readonly string[]).includes(g);

/** Which gesture each seña is read from; a seña left out isn't read by the camera. */
export type Binding = Partial<Record<Sena, Gesture>>;
export const OFFICIAL: Binding = Object.fromEntries(SENAS.map((s) => [s, s])) as Binding;

/** The señas the camera reads well with their official face. */
export const RELIABLE: readonly Sena[] = SENAS.filter((s) => s !== "sena_05" && s !== "sena_12");

/** The gestures the camera looks for under a binding (one per seña). */
export const boundGestures = (binding: Binding): Gesture[] =>
  SENAS.flatMap((s) => (binding[s] ? [binding[s]] : []));

/** The seña a gesture stands for under a binding, if any. */
export function senaFor(binding: Binding, g: Gesture): Sena | null {
  for (const s of SENAS) if (binding[s] === g) return s;
  return null;
}

/** One step of a recording: what the player is asked to do, for how long. */
export interface Step {
  target: Target;
  ms: number;
  /** Which repetition of the script (0, 1, ...): evaluation trains on one and tests on another. */
  rep: number;
}

export const NEUTRAL_MS = 2000;
export const GESTURE_MS = 3000;
export const CONFOUNDER_MS = 4000;

/** Deterministic shuffle (a small LCG), so a rep's order is the same in every recording. */
function shuffled<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  let s = seed * 2654435761 + 1;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * The script of a recording: `reps` rounds, each with every gesture (a neutral face before
 * each) in a shuffled order, then every confounder.
 */
export function recordingScript(
  gestures: readonly Gesture[] = GESTURES,
  opts: { reps?: number; confounders?: readonly Confounder[] } = {},
): Step[] {
  const reps = opts.reps ?? 2;
  const confounders = opts.confounders ?? CONFOUNDERS;
  const steps: Step[] = [];
  for (let rep = 0; rep < reps; rep++) {
    for (const g of shuffled(gestures, rep + 1)) {
      steps.push({ target: "neutral", ms: NEUTRAL_MS, rep });
      steps.push({ target: g, ms: GESTURE_MS, rep });
    }
    for (const c of confounders) steps.push({ target: c, ms: CONFOUNDER_MS, rep });
  }
  steps.push({ target: "neutral", ms: NEUTRAL_MS, rep: reps - 1 });
  return steps;
}
