/**
 * Voice cantos and camera señas at the table: opt-in input methods, off by default, that run
 * entirely in this browser. The microphone and camera are read here (Vosk and MediaPipe in
 * WASM); only the move they recognise is sent, through the same calls as a tap or a key
 * (`/act` for a canto, `/act` or `/sena` for a seña). No audio, image or transcript leaves the
 * device.
 *
 * This module is the pure part: which moves may be said now, the move a recognised phrase
 * stands for, when the camera should run and how a seña made at the camera is played.
 */
import type { GameAction, GameView } from "$lib/api/client";
import { SPOTS, type BodySpot, type Sena } from "$lib/avatar/avatar";
import type { Heard, Legal, VoiceKind } from "$lib/voice/cantos";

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
  "me_voy_al_mazo",
  "nos_vamos_al_mazo",
  "declarar",
]);

/** What may be said now (cards and señas are not spoken), or null when nothing can be. */
export function voiceLegal(actions: readonly GameAction[]): Legal | null {
  const kinds = [
    ...new Set(actions.map((a) => a.kind).filter((k) => VOICE_KINDS.has(k))),
  ] as VoiceKind[];
  if (!kinds.length) return null;
  const numbers = actions
    .filter((a) => a.kind === "declarar" && typeof a.number === "number")
    .map((a) => a.number as number);
  return numbers.length ? { kinds, numbers } : { kinds };
}

/** The legal move a recognised phrase stands for, if it is still legal. */
export function actionForHeard(heard: Heard, actions: readonly GameAction[]): GameAction | null {
  return (
    actions.find(
      (a) => a.kind === heard.kind && (heard.kind !== "declarar" || a.number === heard.number),
    ) ?? null
  );
}

/** When the camera runs once it is switched on: during the player's turn, or the whole game. */
export const CAMERA_WHEN = ["turn", "game"] as const;
export type CameraWhen = (typeof CAMERA_WHEN)[number];
export const isCameraWhen = (v: unknown): v is CameraWhen =>
  (CAMERA_WHEN as readonly unknown[]).includes(v);

/** Señas exist in this game: with partners (pica-pica, one against one, has none). */
export function senasInGame(view: GameView): boolean {
  return view.me !== null && view.seats.length > 2;
}

/**
 * Whether the camera should be reading now. It never runs unless the player switched it on at
 * this table (`on`, which starts off in every game), in a game with señas, before the end.
 * "turn": only while it is the player's turn (the strict mode's señas are moves of the turn).
 * "game": the whole game, for the interactive mode's señas made at any time.
 */
export function cameraWanted(view: GameView, on: boolean, when: CameraWhen): boolean {
  if (!on || !senasInGame(view) || view.result) return false;
  return when === "game" || view.to_act === view.me;
}

/** A seña made at the camera, as the table plays it. */
export type SenaMove =
  | { kind: "act"; action: GameAction }
  | { kind: "timed"; sena: Sena; spot: BodySpot; durationMs: number };

/**
 * How a seña made at the camera is played: in strict mode it is one of the turn's moves (only
 * if it is legal now); in interactive mode, a timed seña at the seña's first spot; otherwise
 * nothing.
 */
export function senaMove(
  sena: Sena,
  durationMs: number,
  actions: readonly GameAction[],
  timed: boolean,
): SenaMove | null {
  const action = actions.find((a) => a.kind === "sena" && a.sena === sena);
  if (action) return { kind: "act", action };
  if (timed) return { kind: "timed", sena, spot: SPOTS[sena][0], durationMs };
  return null;
}
