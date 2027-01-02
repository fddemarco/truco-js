/**
 * Voice calls and camera signals at the table: opt-in input methods, off by default, that run
 * entirely in this browser. The microphone and camera are read here (Vosk and MediaPipe in
 * WASM); only the move they recognise is sent, through the same calls as a tap or a key
 * (`/act` for a call, `/act` or `/signal` for a signal). No audio, image or transcript leaves the
 * device.
 *
 * This module is the pure part: which moves may be said now, the move a recognised phrase
 * stands for, when the camera should run and how a signal made at the camera is played.
 */
import type { GameAction, GameView } from "$lib/api/client";
import { SPOTS, type BodySpot, type Signal } from "$lib/avatar/avatar";
import type { Heard, Legal, VoiceKind } from "$lib/voice/calls";

const VOICE_KINDS: ReadonlySet<string> = new Set<VoiceKind>([
  "truco",
  "retruco",
  "vale_cuatro",
  "envido",
  "real_envido",
  "falta_envido",
  "flor",
  "contraflor",
  "contraflor_al_resto",
  "quiero",
  "no_quiero",
  "son_buenas",
  "fold",
  "team_fold",
  "declare",
]);

/** What may be said now (cards and signals are not spoken), or null when nothing can be. */
export function voiceLegal(actions: readonly GameAction[]): Legal | null {
  const kinds = [
    ...new Set(actions.map((a) => a.kind).filter((k) => VOICE_KINDS.has(k))),
  ] as VoiceKind[];
  if (!kinds.length) return null;
  const numbers = actions
    .filter((a) => a.kind === "declare" && typeof a.number === "number")
    .map((a) => a.number as number);
  return numbers.length ? { kinds, numbers } : { kinds };
}

/** The legal move a recognised phrase stands for, if it is still legal. */
export function actionForHeard(heard: Heard, actions: readonly GameAction[]): GameAction | null {
  return (
    actions.find(
      (a) => a.kind === heard.kind && (heard.kind !== "declare" || a.number === heard.number),
    ) ?? null
  );
}

/** Signals exist in this game: with partners (pica-pica, one against one, has none). */
export function signalsInGame(view: GameView): boolean {
  return view.me !== null && view.seats.length > 2;
}

/**
 * Whether the camera should be reading now. It never runs unless the player switched it on at
 * this table (`on`, which starts off in every game), in a game with signals, before the end.
 * It reads whenever a signal can be made: the whole game in interactive mode, whose signals are made
 * at any time, and only in the player's turn in strict mode, whose signals are moves of the turn.
 */
export function cameraWanted(view: GameView, on: boolean): boolean {
  if (!on || !signalsInGame(view) || view.result) return false;
  return view.mode === "interactive" || view.to_act === view.me;
}

/** A signal made at the camera, as the table plays it. */
export type SignalMove =
  | { kind: "act"; action: GameAction }
  | { kind: "timed"; signal: Signal; spot: BodySpot; durationMs: number };

/**
 * How a signal made at the camera is played: in strict mode it is one of the turn's moves (only
 * if it is legal now); in interactive mode, a timed signal at the signal's first spot; otherwise
 * nothing.
 */
export function signalMove(
  signal: Signal,
  durationMs: number,
  actions: readonly GameAction[],
  timed: boolean,
): SignalMove | null {
  const action = actions.find((a) => a.kind === "signal" && a.signal === signal);
  if (action) return { kind: "act", action };
  if (timed) return { kind: "timed", signal, spot: SPOTS[signal][0], durationMs };
  return null;
}
