/**
 * Rule bots that don't pay every falta envido. The rule bots answer an envido of 2 points and a
 * falta worth the match with one threshold, so a net that trains against them learns that the
 * falta is free money. Any team bot (`base`) can answer it by its chance of winning instead:
 *
 * - `reads-falta/<bar>/<base>` wants a falta sung out of nothing only with a chance of at least
 *   `bar` percent. One that raises its own team's envido says less: a lower bar (`RAISE`). Near
 *   the end the falta is worth less, and the bar falls with it (`barFor`). It always wants if
 *   saying no loses the match.
 * - `varied/<base>` is another of four each match: the base as it is, or with a bar of 50, 75
 *   or 90. A net that meets only one kind learns that every rival folds, or that every one pays.
 *
 * The chance is that of the best tally it knows of (its own, its partners' if it sees their cards,
 * or a partner's "good envido") against as many hands at random as rivals are in the hand. For the
 * lab only: rivals to train and measure against (`resolveTeam`).
 */

import * as A from "../sim/actions.ts";
import { ANSWERING, isSignal, NOBODY } from "../sim/teamTable.ts";
import type { Rng } from "../sim/rng.ts";
import {
  buildTeam,
  registerTeam,
  type TeamBot,
  type TeamObservation,
  type TeamSpec,
} from "../bots/team.ts";

/** Percent of the times that a tally of 20, 21 ... 33 wins against 1, 2 or 3 hands at random, a
 * tie being half (4 million deals each). Below 20 it hardly ever does. */
const WINS = [
  [42, 45, 49, 53, 59, 65, 72, 79, 85, 90, 93, 96, 98, 99],
  [18, 21, 24, 29, 34, 42, 51, 63, 73, 80, 87, 92, 96, 99],
  [7, 9, 12, 15, 20, 27, 36, 50, 62, 72, 81, 89, 94, 98],
];
const RAISE = 55;
/** The bars of `varied`; 0: the base's own answer. */
const VARIED = [0, 50, 75, 90];

/** What a partner's "good envido" is worth: the least it is shown with is 28. */
const SHOWN = 29;

function knownTally(obs: TeamObservation, share: boolean): number {
  let best = obs.myTally();
  for (let s = obs.team; s < obs.m.players; s += 2) {
    if (s === obs.seat || !obs.m.isActive(s)) continue;
    if (share) best = Math.max(best, obs.mateTally[s]);
    else if (obs.shownEnvido(s)) best = Math.max(best, SHOWN);
  }
  return best;
}

/** The chance, in percent, that `tally` wins the envido against `rivals` hands at random. */
export function envidoWins(tally: number, rivals: number): number {
  return tally < 20 ? 0 : WINS[rivals - 1][tally - 20];
}

/** The bar for a falta worth `points`. With 1 or 2 at stake a no gives away about as much as
 * losing, so any tally will do; with 3 to 5 it already takes a good one. Measured by playing out
 * both answers to the champions' faltas. */
export function barFor(points: number, bar: number, raised: boolean): number {
  if (points <= 2) return 0;
  return Math.min(bar, raised ? RAISE : points <= 5 ? 75 : 100);
}

/** The answer to the falta envido pending, or -1 if there is none. */
function answerFalta(obs: TeamObservation, bar: number, share: boolean): number {
  const m = obs.m;
  if (m.phase !== ANSWERING || m.envidoPending === NOBODY) return -1;
  if (m.envidoCalls[m.envidoLen - 1] !== A.FALTA_ENVIDO - A.ENVIDO) return -1;
  const them = 1 - obs.team;
  // What the falta gives them: in the lower half, all they lack for the match.
  const from = barFor(m.envidoValue(true, them), bar, m.envidoLen > 1);
  let rivals = 0;
  for (let s = them; s < m.players; s += 2) if (m.isActive(s)) rivals++;
  const foldLoses = m.liveScore(them) + m.envidoValue(false, them) >= m.target;
  const wants = foldLoses || envidoWins(knownTally(obs, share), rivals) >= from;
  return wants || !obs.isLegal(A.NO_QUIERO) ? A.QUIERO : A.NO_QUIERO;
}

/** `spec` as it is, but for its answer to a falta: `bar()` percent, or its own if that is 0. */
function reader(name: string, spec: TeamSpec, bar: (rng: Rng) => number, reset?: () => void) {
  const base = buildTeam(spec);
  const share = Number(spec.params?.share ?? 0) === 1 || spec.params?.layer === "oracle";
  return {
    name,
    act(obs, rng) {
      const from = bar(rng);
      const a = base.act(obs, rng);
      // Its signals first: they are free, and answer nothing.
      const answer = from && !isSignal(a) ? answerFalta(obs, from, share) : -1;
      return answer < 0 ? a : answer;
    },
    signal: base.signal && ((obs, rng) => base.signal!(obs, rng)),
    reset() {
      reset?.();
      base.reset?.();
    },
  } satisfies TeamBot;
}

/** The families, given how to resolve a bot's name. */
export function registerFaltaReaders(resolve: (name: string) => TeamSpec): void {
  registerTeam("reads-falta", (params) =>
    reader("reads-falta", resolve(String(params.base)), () => Number(params.bar)),
  );
  registerTeam("varied", (params) => {
    let bar = -1;
    return reader(
      "varied",
      resolve(String(params.base)),
      (rng) => (bar < 0 ? (bar = VARIED[rng.int(VARIED.length)]) : bar),
      () => (bar = -1),
    );
  });
}
