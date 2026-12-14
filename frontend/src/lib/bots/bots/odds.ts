/**
 * The approximate chance of winning each canto from the cards a seat has seen, as data
 * tables (`tables.json`, written by `pnpm lab tables`):
 *
 * - envido: P(my tanto wins the envido) by position (mano or pie), my tanto, and the envido
 *   value of the rival's card on the table, if the rival already played one (11.1, 11.6).
 * - truco: P(I win the mano) by position, the rondas so far (won, lost, parda), the card on
 *   the table (mine or the rival's, by truco rank) and my cards left (by truco rank). This is
 *   what truco, retruco and vale cuatro are played for (12).
 *
 * Both are Monte Carlo over random deals played out with the smart bot's card play and no
 * cantos, so they average over every rival hand that fits what is visible. A key seen too
 * rarely falls back to a coarser one (without the table, then without the rondas).
 */

import { ENVIDO, RANK } from "../sim/cards.ts";
import { PARDA } from "../sim/duel.ts";
import type { Duel } from "../sim/duel.ts";
import tablesJson from "../tables.json" with { type: "json" };

export type Tables = {
  meta: { deals: number; seed: number; minSamples: number };
  envido: Record<string, number>;
  truco: Record<string, number>;
};

export const TABLES = tablesJson as Tables;

/** Envido keys, most specific first: `m|27|5` (mano, tanto 27, rival showed a 5), `m|27`. */
export function envidoKeys(d: Duel, seat: number, tanto: number): [string, string] {
  const pos = d.mano === seat ? "m" : "p";
  const coarse = `${pos}|${tanto}`;
  let shown = "-";
  if (d.rondas === 0 && d.inRonda === 1 && d.playedBy[0] !== seat)
    shown = String(ENVIDO[d.played[0]]);
  return [`${coarse}|${shown}`, coarse];
}

/** Truco keys, most specific first: `p|W|r12|10.3` (pie, won the first ronda, the rival's
 * 7 de espadas on the table, my 3 and 6 left), then without the table, then without rondas. */
export function trucoKeys(d: Duel, seat: number): [string, string, string] {
  const pos = d.mano === seat ? "m" : "p";
  let rondas = "";
  for (let i = 0; i < d.rondas; i++) {
    rondas += d.results[i] === seat ? "W" : d.results[i] === PARDA ? "P" : "L";
  }
  let table = "-";
  if (d.inRonda === 1) {
    const at = d.rondas * 2;
    table = (d.playedBy[at] === seat ? "m" : "r") + RANK[d.played[at]];
  }
  const ranks: number[] = [];
  for (let i = seat * 3; i < seat * 3 + 3; i++) if (d.hand[i] >= 0) ranks.push(RANK[d.hand[i]]);
  ranks.sort((a, b) => b - a);
  const mine = ranks.join(".");
  return [`${pos}|${rondas}|${table}|${mine}`, `${pos}|${rondas}|-|${mine}`, `${pos}||-|${mine}`];
}

function lookup(table: Record<string, number>, keys: string[], fallback: number): number {
  for (const k of keys) {
    const p = table[k];
    if (p !== undefined) return p;
  }
  return fallback;
}

export function envidoChance(d: Duel, seat: number, tanto: number, t = TABLES): number {
  return lookup(t.envido, envidoKeys(d, seat, tanto), 0.5);
}

export function trucoChance(d: Duel, seat: number, t = TABLES): number {
  return lookup(t.truco, trucoKeys(d, seat), 0.5);
}
