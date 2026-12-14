/**
 * A strategy from counterfactual regret minimization (`lab/cfr.ts`, MCCFR on the 1v1 mano):
 * an equilibrium approximation of an abstracted game, so by design hard to exploit in it.
 *
 * Abstraction (`infoKey`): my cards left by truco rank class (4 classes), my tanto in 6 buckets
 * while the envido is open, whether each side lacks 6 or less, whether I'm mano, and the mano's
 * history (each finished trick as won, lost or parda, the rival's card waiting on the table by
 * rank class, every canto). Moves are macros:
 * a card by its place in my hand (strongest first) or a canto. Info sets the table doesn't
 * have fall back to `fallback` (the champion by default).
 */

import * as A from "../sim/actions.ts";
import { RANK } from "../sim/cards.ts";
import type { Duel } from "../sim/duel.ts";
import type { Rng } from "../sim/rng.ts";
import { build, register, type Bot, type BotSpec, type Params } from "./bot.ts";
import type { Observation } from "./obs.ts";
import cfrJson from "../cfr.json" with { type: "json" };

const TANTO_BUCKETS = [20, 23, 26, 28, 30, 33];

function lackBucket(lack: number): number {
  return lack <= 6 ? 0 : 1;
}

/** Truco rank classes: bravas (anchos and sietes buenos), 3s and 2s, 1 falso to 11, the rest. */
function rankClass(card: number): string {
  const r = RANK[card];
  return r >= 11 ? "A" : r >= 9 ? "B" : r >= 6 ? "C" : "D";
}

/** My cards in hand, strongest first (ties by card id), written to `out`; returns how many. */
export function sortedHand(d: Duel, seat: number, out: Int8Array): number {
  let n = 0;
  for (let i = seat * 3; i < seat * 3 + 3; i++) if (d.hand[i] >= 0) out[n++] = d.hand[i];
  for (let i = 1; i < n; i++) {
    for (
      let j = i;
      j > 0 &&
      (RANK[out[j]] > RANK[out[j - 1]] ||
        (RANK[out[j]] === RANK[out[j - 1]] && out[j] < out[j - 1]));
      j--
    ) {
      const t = out[j];
      out[j] = out[j - 1];
      out[j - 1] = t;
    }
  }
  return n;
}

const hand = new Int8Array(3);

/** The information set of `seat` in `d` (only what `seat` can see). */
export function infoKey(d: Duel, seat: number): string {
  const n = sortedHand(d, seat, hand);
  let k = "";
  for (let i = 0; i < n; i++) k += rankClass(hand[i]);
  if (d.envidoOpen() || d.envidoPending !== -1) {
    const t = d.tantoOf(seat);
    k += TANTO_BUCKETS.findIndex((b) => t <= b);
  }
  k += `|${lackBucket(d.target - d.liveScore(seat))}${lackBucket(d.target - d.liveScore(1 - seat))}${d.mano === seat ? "m" : "p"}|`;
  // Cards come in pairs (one trick each): write each finished trick's result, and the rival's
  // card if it waits on the table. Cantos are written as they come.
  let first = -1;
  let firstWho = -1;
  for (let i = 0; i < d.logLen; i++) {
    const who = d.log[i] >> 6;
    const a = d.log[i] & 63;
    if (a >= A.ENVIDO) {
      k += (who === seat ? "" : "^") + String.fromCharCode(48 + a - A.ENVIDO);
    } else if (first < 0) {
      first = a;
      firstWho = who;
    } else {
      const mine = firstWho === seat ? first : a;
      const theirs = firstWho === seat ? a : first;
      k += RANK[mine] > RANK[theirs] ? "W" : RANK[mine] < RANK[theirs] ? "L" : "P";
      first = -1;
    }
  }
  if (first >= 0 && firstWho !== seat) k += rankClass(first).toLowerCase();
  return k;
}

/** The legal macros: 0-2 = the card in that place of my sorted hand, else the action itself. */
export function legalMacros(
  d: Duel,
  seat: number,
  legal: ArrayLike<number>,
  nLegal: number,
  out: number[],
): number {
  const n = sortedHand(d, seat, hand);
  let m = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < nLegal; j++) if (legal[j] === hand[i]) out[m++] = i;
  }
  for (let j = 0; j < nLegal; j++) if (legal[j] >= A.ENVIDO) out[m++] = legal[j];
  return m;
}

export function actionOf(d: Duel, seat: number, macro: number): number {
  if (macro >= A.ENVIDO) return macro;
  sortedHand(d, seat, hand);
  return hand[macro];
}

export type CfrTable = {
  meta: { iterations: number; infosets: number; minVisits: number };
  /** Info set -> probabilities (percent) of its legal macros, in `legalMacros` order. */
  sets: Record<string, number[]>;
};

export class CfrBot implements Bot {
  readonly name = "cfr";
  private readonly table: CfrTable;
  private readonly fallback: Bot;
  /** "answers": use the table only where no card can be played (answering a canto). */
  private readonly scope: "all" | "answers";
  private readonly macros: number[] = [];
  hits = 0;
  misses = 0;
  constructor(table: CfrTable, fallback: Bot, scope: "all" | "answers" = "all") {
    this.table = table;
    this.fallback = fallback;
    this.scope = scope;
  }
  reset(): void {
    this.fallback.reset?.();
  }
  act(obs: Observation, rng: Rng): number {
    const d = obs.d;
    // The fallback sees every observation, so a stateful one keeps its memory.
    const backup = this.fallback.act(obs, rng);
    if (this.scope === "answers" && obs.legal.slice(0, obs.nLegal).some((a) => a < A.ENVIDO))
      return backup;
    const p = this.table.sets[infoKey(d, obs.seat)];
    const m = legalMacros(d, obs.seat, obs.legal, obs.nLegal, this.macros);
    if (!p || p.length !== m) {
      this.misses++;
      return backup;
    }
    this.hits++;
    let u = rng.next() * p.reduce((a, b) => a + b, 0);
    for (let i = 0; i < m; i++) {
      u -= p[i];
      if (u <= 0) return actionOf(d, obs.seat, this.macros[i]);
    }
    return actionOf(d, obs.seat, this.macros[m - 1]);
  }
}

/** The trained table (`pnpm lab cfr` writes cfr.json). Not imported by `index.ts`, so the app
 * only ships it if it imports this module. */
export const TABLE = cfrJson as CfrTable;

register("cfr", (params: Params) => {
  const fb: BotSpec = JSON.parse(String(params.fallback ?? '{"family":"odds"}'));
  return new CfrBot(TABLE, build(fb), params.scope === "answers" ? "answers" : "all");
});
