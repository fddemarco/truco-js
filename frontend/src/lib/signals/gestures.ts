/**
 * What the camera looks for. A gesture is a face the camera reads;
 * each signal is bound to one gesture. By default that is the official one (Annex C.2), but the
 * camera may accept an easier face for a signal it reads badly (biting the lower lip, wrinkling
 * the nose): the gesture is only input, like the wheel, and the table still shows the official
 * signal on the player's avatar.
 *
 * Pure: no camera, no DOM.
 */
import { SIGNALS, type Signal } from "$lib/avatar/avatar";

/** Easier faces the camera may accept instead of an official signal. */
export const ALTERNATIVES = ["frown", "pressed_lips", "closed_eyes"] as const;
export type Alternative = (typeof ALTERNATIVES)[number];

/** A gesture: an official signal's face (its signal id) or an alternative. */
export type Gesture = Signal | Alternative;
export const GESTURES: readonly Gesture[] = [...SIGNALS, ...ALTERNATIVES];

export const isSignal = (g: string): g is Signal => (SIGNALS as readonly string[]).includes(g);
export const isGesture = (g: string): g is Gesture => (GESTURES as readonly string[]).includes(g);

/** Which gesture each signal is read from; a signal left out isn't read by the camera. */
export type Binding = Partial<Record<Signal, Gesture>>;
export const OFFICIAL: Binding = Object.fromEntries(SIGNALS.map((s) => [s, s])) as Binding;

/** The signals the camera reads well with their official face. */
export const RELIABLE: readonly Signal[] = SIGNALS.filter(
  (s) => s !== "signal_05" && s !== "signal_12",
);

/** The gestures the camera looks for under a binding (one per signal). */
export const boundGestures = (binding: Binding): Gesture[] =>
  SIGNALS.flatMap((s) => (binding[s] ? [binding[s]] : []));

/** The signal a gesture stands for under a binding, if any. */
export function signalFor(binding: Binding, g: Gesture): Signal | null {
  for (const s of SIGNALS) if (binding[s] === g) return s;
  return null;
}
