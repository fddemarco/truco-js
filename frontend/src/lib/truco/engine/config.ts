/**
 * The rule modes and the formats, chosen when a game starts.
 *
 * - Strict: a fixed set of moves, for the bots and for who wants tight rules. The envido is settled
 *   at once, only the player in turn sings, and a signal is a move that is noticed by chance.
 * - Interactive: a real table, with the engine as referee. Calls out of turn, irregular calls,
 *   envido declarations that can be claimed about, cover, showing cards and timed signals.
 *
 * Each is played in five formats: `rulebook` (three against three, full table hands alternating
 * with pica-pica, 15.1) and `full_table` (without it); `pairs_pica_pica` and `pairs`, the same with
 * two against two, which the rulebook doesn't have; and `pica_pica`, one against one, where each
 * hand is a duel scored like any hand: a falta envido is what the leader lacks (11.3), not 6.
 */
import type { Format, RuleMode, Schemas } from "$lib/api/client";
import type { Scoring } from "./scoring";

export type Signal = Schemas["Signal"];
export type BodySpot = Schemas["BodySpot"];

export interface Config {
  mode: RuleMode;
  format: Format;
  scoring: Scoring;
}

export const playersOf = (format: Format): number =>
  format === "pica_pica" ? 2 : format.startsWith("pairs") ? 4 : 6;
/** Full table hands alternate with pica-pica ones (15.1). */
export const isMixed = (format: Format): boolean =>
  format === "rulebook" || format === "pairs_pica_pica";

/** Strict: the chance that each partner notices a signal, and that each rival does. */
export const NOTICE = 0.8;
export const LEAK = 0.15;
/** The signals each player may make as moves between two moves of the game. */
export const SIGNALS_PER_TURN = 3;

/** Where each signal is made (C.2), from the view of who makes it. There is no 08 to 11 (C.3). */
export const SPOTS: Record<Signal, BodySpot> = {
  signal_01: "eyebrows", // the 1 of swords: raise both eyebrows
  signal_02: "right_eye", // the 1 of clubs: wink
  signal_03: "right_mouth_corner", // the 7 of swords
  signal_04: "left_mouth_corner", // the 7 of coins
  signal_05: "lower_lip", // a three: bite it
  signal_06: "lips", // a two: a kiss
  signal_07: "mouth", // a false ancho: open it a little
  signal_12: "nose", // a good envido: wrinkle it
};
export const SIGNALS = Object.keys(SPOTS) as Signal[];

/** Strict, or a bot's: a signal that reached who watched. */
export interface SignalSeen {
  seat: number;
  signal: Signal;
  /** From 0. */
  round: number;
}

/** Interactive: a signal on the face of who makes it, for a while. Anybody may see it (14.4). */
export interface SignalEvent {
  seat: number;
  signal: Signal;
  spot: BodySpot;
  target: number | null;
  start_ms: number;
  duration_ms: number;
}
