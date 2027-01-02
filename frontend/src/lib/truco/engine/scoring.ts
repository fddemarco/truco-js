/**
 * How long a match is and what each call pays (1.3-1.5, 11.9, 12.2, Annex B), by the rulebook or by
 * what the table agreed on (docs/truco-variants.md).
 *
 * A chain is the calls sung in one family, envido or truco. What the table didn't set is worth:
 * - quiero: the rulebook's. Envido 2 and real envido 3, added up; a falta envido, what
 *   `faltaPoints` says; truco, its level and one more.
 * - no quiero: what the chain without its last call pays, as the table set it, or 1 (B.3, 12.2).
 */
import type { ChainSetup, FaltaRule, PicaPicaRule, ScoringInfo } from "$lib/api/client";
import {
  ENVIDO_CHAINS,
  isEnvidoChain,
  isTruco,
  TRUCO_CALLS,
  type FlorCall,
  type TrucoCall,
} from "./calls.ts";

export const MIN_TARGET = 10;
export const MAX_TARGET = 60;
export const MAX_CHAIN_POINTS = 60;
export const PICA_PICA_FROM = 5; // 15.1
const PICA_PICA_MARGIN = 5; // 15.1: it stops when a team is this close to the target (25 of 30)
export const PICA_PICA_FALTA_ENVIDO = 6; // 15.8
export const FLOR_POINTS = 3;
const FLOR_REFUSED_POINTS = 4;
const CONTRAFLOR_POINTS = 6;

type Chain = readonly string[];
type Pair = readonly [number, number];

export interface Scoring {
  target: number;
  /** The chains with points of their own. */
  chains: Required<ChainSetup>[];
  /**
   * A falta envido that is accepted: `rulebook` (the match while both teams are in the lower half,
   * else what the leader lacks, 11.3), `leader` (always what the leader lacks) or `match` (what
   * its winner lacks).
   */
  falta: FaltaRule;
  flor: boolean;
  /** What a team gets when the other folds before playing a card or singing: 1, or 2. */
  early_fold: number;
  /** A pica-pica hand gives every point of its duels (15.1), or only the `difference`. */
  pica_pica: PicaPicaRule;
}

export const RULEBOOK: Scoring = {
  target: 30,
  chains: [],
  falta: "rulebook",
  flor: false,
  early_fold: 1,
  pica_pica: "sum",
};

/** What is at stake in an envido or a flor depends on where it is sung and the score. */
export interface Stakes {
  /** In a duel of a pica-pica hand. */
  picaPica: boolean;
  scores: Pair;
  /** The team that takes the points. */
  winner: number;
}

/** The family of a chain that can be sung, or null. */
export function chainFamily(chain: Chain): "envido" | "truco" | null {
  if (isEnvidoChain(chain)) return "envido";
  const levels = chain.filter(isTruco).map((call) => TRUCO_CALLS.indexOf(call));
  // It only climbs; a jump is an irregular call that nobody objected to (12.1, 12.3).
  const climbs = levels.every((level, i) => i === 0 || level > levels[i - 1]);
  return levels.length > 0 && levels.length === chain.length && climbs ? "truco" : null;
}

/** What is wrong with a table's scoring, or null. */
export function scoringError(s: Scoring): string | null {
  if (!(s.target >= MIN_TARGET && s.target <= MAX_TARGET))
    return `the target must be between ${MIN_TARGET} and ${MAX_TARGET}`;
  if (s.early_fold !== 1 && s.early_fold !== 2) return "an early fold is worth 1 or 2 points";
  const seen = new Set<string>();
  for (const { chain, quiero, no_quiero } of s.chains) {
    const name = chain.join(" → ") || "(empty)";
    if (chainFamily(chain) === null) return `not a call chain: ${name}`;
    if (seen.has(name)) return `chain defined twice: ${name}`;
    seen.add(name);
    for (const points of [quiero, no_quiero])
      if (points !== null && !(points >= 0 && points <= MAX_CHAIN_POINTS))
        return `points must be between 0 and ${MAX_CHAIN_POINTS}`;
  }
  return null;
}

/** 0-15 is the lower half and 16-30 the upper one (1.4), whatever the target. */
export const lowerHalfMax = (s: Scoring): number => Math.floor(s.target / 2);
export const picaPicaUntil = (s: Scoring): number => s.target - PICA_PICA_MARGIN;
/** What goes past the target doesn't count (1.5). */
export const capped = (s: Scoring, current: number, gained: number): number =>
  Math.min(s.target, current + gained);
/** The pica-pica hand scores once its last duel ends, so no duel can end the match before. */
export const byDifference = (s: Scoring): boolean => s.pica_pica === "difference";

/** What a pica-pica hand gives each team, from what they won in its duels. */
export function picaPicaPoints(s: Scoring, won: Pair): [number, number] {
  const least = byDifference(s) ? Math.min(...won) : 0;
  return [won[0] - least, won[1] - least];
}

const own = (s: Scoring, chain: Chain) => s.chains.find((c) => c.chain.join() === chain.join());

export function envidoPoints(s: Scoring, calls: Chain, accepted: boolean, at: Stakes): number {
  if (accepted) return envidoQuiero(s, calls, at);
  const refused = own(s, calls)?.no_quiero ?? null;
  if (refused !== null) return refused;
  return calls.length > 1 ? envidoQuiero(s, calls.slice(0, -1), at) : 1;
}

function envidoQuiero(s: Scoring, calls: Chain, at: Stakes): number {
  const quiero = own(s, calls)?.quiero ?? null;
  if (quiero !== null) return quiero;
  if (calls.at(-1) === "falta_envido") return faltaPoints(s, at);
  return calls.reduce((sum, call) => sum + (call === "envido" ? 2 : 3), 0);
}

/** A falta envido that is accepted, by the table's rule (11.3). */
export function faltaPoints(s: Scoring, { picaPica, scores, winner }: Stakes): number {
  if (picaPica) return PICA_PICA_FALTA_ENVIDO;
  const lowerHalf = Math.max(...scores) <= lowerHalfMax(s);
  const decides = s.falta === "match" || (s.falta === "rulebook" && lowerHalf);
  return s.target - (decides ? scores[winner] : Math.max(...scores));
}

/** A flor that a rival answered, with `flores` in the hand. */
export function florPoints(
  s: Scoring,
  calls: readonly FlorCall[],
  accepted: boolean,
  flores: number,
  at: Stakes,
): number {
  if (!accepted) return calls.length > 2 ? CONTRAFLOR_POINTS : FLOR_REFUSED_POINTS;
  if (calls.at(-1) !== "contraflor_al_resto") return CONTRAFLOR_POINTS;
  return faltaPoints(s, at) + FLOR_POINTS * flores;
}

/** The hand, with these calls accepted. */
export function trucoQuiero(s: Scoring, calls: readonly TrucoCall[]): number {
  if (!calls.length) return 1;
  return own(s, calls)?.quiero ?? TRUCO_CALLS.indexOf(calls.at(-1)!) + 2;
}

/**
 * What whoever sang gets when the last of `calls` isn't accepted: what the level below it is worth
 * (12.2), also when it was sung skipping that one (12.3).
 */
export function trucoNoQuiero(s: Scoring, calls: readonly TrucoCall[]): number {
  const refused = own(s, calls)?.no_quiero ?? null;
  if (refused !== null) return refused;
  const last = TRUCO_CALLS.indexOf(calls.at(-1)!);
  const below = calls.slice(0, -1);
  const skipped = last > 0 && (!below.length || TRUCO_CALLS.indexOf(below.at(-1)!) !== last - 1);
  return trucoQuiero(s, skipped ? TRUCO_CALLS.slice(0, last) : below);
}

/** Every way to climb: the ladder, and the jumps. */
const TRUCO_CHAINS: TrucoCall[][] = [
  ...TRUCO_CALLS.map((call) => [call]),
  ["truco", "retruco"],
  ["truco", "vale_cuatro"],
  ["retruco", "vale_cuatro"],
  [...TRUCO_CALLS],
];

/** The chains a table can give points to, with the rulebook's. */
export function scoringInfo(): ScoringInfo {
  const at: Stakes = { picaPica: false, scores: [0, 0], winner: 0 };
  return {
    target: RULEBOOK.target,
    chains: [
      ...ENVIDO_CHAINS.map((chain) => ({
        family: "envido" as const,
        chain: [...chain],
        quiero: chain.at(-1) === "falta_envido" ? null : envidoPoints(RULEBOOK, chain, true, at),
        no_quiero: envidoPoints(RULEBOOK, chain, false, at),
      })),
      ...TRUCO_CHAINS.map((chain) => ({
        family: "truco" as const,
        chain: [...chain],
        quiero: trucoQuiero(RULEBOOK, chain),
        no_quiero: trucoNoQuiero(RULEBOOK, chain),
      })),
    ],
  };
}
