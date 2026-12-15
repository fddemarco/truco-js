/**
 * What the camera looks for (experiment, `/lab/senas`). A gesture is a face the camera reads;
 * each seña is bound to one gesture. By default that is the official one (Anexo C.2), but the
 * camera may accept an easier face for a seña it reads badly (biting the lower lip, wrinkling
 * the nose): the gesture is only input, like the wheel, and the table still shows the official
 * seña on the player's avatar.
 *
 * Pure: no camera, no DOM.
 */
import { SENAS, type Sena } from "$lib/avatar/avatar";

/** Easier faces the camera may accept instead of an official seña. */
export const ALTERNATIVES = ["ceno", "cachetes", "labios_apretados", "ojos_cerrados"] as const;
export type Alternative = (typeof ALTERNATIVES)[number];

/** A gesture: an official seña's face (its seña id) or an alternative. */
export type Gesture = Sena | Alternative;
export const GESTURES: readonly Gesture[] = [...SENAS, ...ALTERNATIVES];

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
