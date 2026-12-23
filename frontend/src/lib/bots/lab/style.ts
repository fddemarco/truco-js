/**
 * How differently two bots play (`pnpm lab style`), whatever their strength. A bot's
 * fingerprint is how often it makes each kind of move in each kind of situation, kept apart for
 * each rival, so a bot that adapts shows it. The distance between two bots is the share of
 * their moves that would have to change to make one play like the other: the total variation
 * between their moves in a situation, averaged over the situations both met.
 *
 * Every bot plays the same deals against the same rivals. Two samples of one bot are never
 * exactly alike, so a bot's distance to itself on other deals (`noise`) says how much of a
 * distance is chance.
 */

import * as A from "../sim/actions.ts";
import { RANK } from "../sim/cards.ts";
import { PARDA } from "../sim/duel.ts";
import { Partido } from "../sim/partido.ts";
import { mix, Rng } from "../sim/rng.ts";
import { build, Observation, observe, type BotSpec } from "../bots/index.ts";
import { envidoChance, trucoChance } from "../bots/odds.ts";
import { nameOf, resolve } from "./catalog.ts";

/** Moves by kind: a card by its place in the hand, the cantos, the answers, the mazo. */
export const KINDS = 13;
const CARD = 0; // the only card, or the lowest, middle or highest in hand
const CANTO = 4;

export function kindOf(obs: Observation, action: number): number {
  if (action >= A.ENVIDO) return CANTO + action - A.ENVIDO;
  const cards: number[] = [];
  const n = obs.myCards(cards);
  if (n === 1) return CARD;
  const below = cards.filter((c) => RANK[c] < RANK[action]).length;
  const above = cards.filter((c) => RANK[c] > RANK[action]).length;
  return CARD + (above === 0 ? 3 : below === 0 ? 1 : 2);
}

const third = (p: number) => (p < 1 / 3 ? 0 : p < 2 / 3 ? 1 : 2);

/** The kind of situation: what is asked of the bot, how good its cards are for it (thirds of
 * the win-chance tables), the ronda and who won the first one, and mano or pie. */
export function situationOf(obs: Observation): string {
  const d = obs.d;
  const envidoOpen = d.envidoOpen() || d.answeringEnvido();
  const tanto = envidoOpen ? third(envidoChance(d, obs.seat, obs.myTanto())) : "-";
  const truco = third(trucoChance(d, obs.seat));
  const first = d.rondas === 0 ? "-" : [obs.seat, obs.rival, PARDA].indexOf(d.results[0]);
  const asked = d.answeringEnvido() ? "envido" : obs.isLegal(A.QUIERO) ? "truco" : "turn";
  return `${asked}|${tanto}|${truco}|${d.rondas}${first}|${d.inRonda}|${d.trucoLevel}`;
}

/** Moves by kind in each situation, per rival. */
export type Fingerprint = Map<string, Float64Array>;

/** `spec` against each of `rivals`, `partidos` each, on the deals of `seed`. */
export function fingerprint(
  spec: BotSpec,
  rivals: BotSpec[],
  partidos: number,
  seed: number,
): Fingerprint {
  const out: Fingerprint = new Map();
  const obs = new Observation();
  const me = build(spec);
  for (let r = 0; r < rivals.length; r++) {
    const rival = build(rivals[r]);
    for (let g = 0; g < partidos; g++) {
      const deals = new Rng(mix(seed, r, g, 1));
      const dice = [new Rng(mix(seed, r, g, 2)), new Rng(mix(seed, r, g, 3))];
      me.reset?.();
      rival.reset?.();
      const p = new Partido(30, g & 1);
      while (!p.finished) {
        const d = p.deal(deals);
        while (!d.finished) {
          const seat = d.toAct;
          observe(d, seat, obs);
          const action = (seat === 0 ? me : rival).act(obs, dice[seat]);
          if (seat === 0) {
            const key = `${r}|${situationOf(obs)}`;
            let moves = out.get(key);
            if (!moves) out.set(key, (moves = new Float64Array(KINDS)));
            moves[kindOf(obs, action)]++;
          }
          d.apply(action);
        }
        p.close();
      }
    }
  }
  return out;
}

const total = (xs: Float64Array) => xs.reduce((a, x) => a + x, 0);

/** The distance between two fingerprints, 0 (the same moves) to 1 (never the same). A situation
 * counts as often as both met it; one met fewer than `min` times by either says nothing. */
export function distance(a: Fingerprint, b: Fingerprint, min = 20): number {
  let sum = 0;
  let weight = 0;
  for (const [key, x] of a) {
    const y = b.get(key);
    if (!y) continue;
    const nx = total(x);
    const ny = total(y);
    if (nx < min || ny < min) continue;
    let tv = 0;
    for (let i = 0; i < KINDS; i++) tv += Math.abs(x[i] / nx - y[i] / ny) / 2;
    const w = Math.min(nx, ny);
    sum += w * tv;
    weight += w;
  }
  return weight ? sum / weight : 1;
}

/** Rivals that draw out different sides of a bot. */
const RIVALS = ["odds2-pool-1", "zorro", "sheriff", "mentiroso", "maniac", "champion"];

export type Near = { name: string; distance: number };
export type Style = {
  name: string;
  /** Its distance to itself on other deals. */
  noise: number;
  /** The bots of the table, nearest first. */
  near: Near[];
};
export type StyleReport = {
  cands: Style[];
  offered: { name: string; nearest: Near }[];
  /** The median of how far each bot of the table is from its nearest one. */
  bar: number;
};

/** How far `cands` play from the bots the table offers. A candidate has a style of its own when
 * its nearest one is at least as far as the table's bots are from each other (the median). */
export function ownStyle(
  cands: BotSpec[],
  offered: BotSpec[],
  partidos: number,
  seed: number,
  rivals: BotSpec[] = RIVALS.map(resolve),
): StyleReport {
  const print = (b: BotSpec, s = seed) => fingerprint(b, rivals, partidos, s);
  const table = offered.map((b) => ({ name: nameOf(b), moves: print(b) }));
  const nearTo = (moves: Fingerprint, but?: string): Near[] =>
    table
      .filter((o) => o.name !== but)
      .map((o) => ({ name: o.name, distance: distance(moves, o.moves) }))
      .sort((x, y) => x.distance - y.distance);
  const nearest = table.map((b) => ({ name: b.name, nearest: nearTo(b.moves, b.name)[0] }));
  const sorted = nearest.map((x) => x.nearest.distance).sort((x, y) => x - y);
  const mid = sorted.length >> 1;
  return {
    cands: cands.map((b) => {
      const moves = print(b);
      return { name: nameOf(b), noise: distance(moves, print(b, seed + 1)), near: nearTo(moves) };
    }),
    offered: nearest,
    bar: sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2,
  };
}

const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
const near = (n: Near) => `${n.name} ${pct(n.distance)}`;

export function formatStyles(r: StyleReport): string {
  return [
    `Share of its moves that differ from each bot of the table. The bar is the median distance from a bot of the table to its nearest one: ${pct(r.bar)}.`,
    "",
    "| Bot | Nearest | Next | Next | Itself, other deals | Own style |",
    "| --- | --- | --- | --- | --- | --- |",
    ...r.cands.map(
      (c) =>
        `| ${c.name} | ${c.near.slice(0, 3).map(near).join(" | ")} | ${pct(c.noise)} | ${c.near[0].distance >= r.bar ? "yes" : "no"} |`,
    ),
    "",
    "| Bot of the table | Nearest |",
    "| --- | --- |",
    ...r.offered.map((o) => `| ${o.name} | ${near(o.nearest)} |`),
  ].join("\n");
}
