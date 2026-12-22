/**
 * Where a bot loses the partido by choosing badly: it plays whole partidos against the pool,
 * and at each of its decisions every legal move is played out on the same real cards, both
 * bots going on by their own policies. A move is worth the chance of the partido at the mano's
 * end (`partidoChances`), so the luck of the deal is the same for every move and what's left is
 * the choice. Decisions are added up by situation (`situationKey`, the answers it could give and
 * whether either side is near the end). It sees one mano at a time: a move that pays in later
 * manos (a trap being set) counts as a loss here.
 */

import { build, type Bot, type BotSpec } from "../bots/bot.ts";
import "../bots/index.ts";
import { Observation, observe } from "../bots/obs.ts";
import { actionFor, macroOf, MACROS } from "../bots/rl.ts";
import { SmartBot } from "../bots/smart.ts";
import { ENVIDO } from "../sim/actions.ts";
import { Duel } from "../sim/duel.ts";
import { Partido } from "../sim/partido.ts";
import { Rng } from "../sim/rng.ts";
import { leakKey } from "./situations.ts";

export const MOVES = [
  "a card",
  "envido",
  "real envido",
  "falta envido",
  "truco or its raise",
  "quiero",
  "no quiero",
  "mazo",
];
const CANTOS = ["envido", "real envido", "falta envido", "truco", "retruco", "vale cuatro"];
const ANSWERS = ["quiero", "no quiero", "mazo"];

export type Leak = {
  key: string;
  /** Decisions seen in this situation. */
  n: number;
  /** Chance of the partido lost per decision, best move against the one chosen. */
  loss: number;
  better: string;
  /** The first of them seen, in words. */
  example: string;
};
export type Leaks = {
  manos: number;
  decisions: number;
  /** Mean loss per decision over the situations seen often enough. */
  loss: number;
  /** Share of all the loss in the costliest tenth of the decisions. */
  topTenth: number;
  /** Costliest first, by loss times how often they come up. */
  leaks: Leak[];
};

export type Cell = {
  n: [number, number];
  chosen: [number, number];
  worth: [Float64Array, Float64Array];
  mask: number;
  example: string;
};

function describe(d: Duel, me: number, tanto: number): string {
  const who = (seat: number) => (seat === me ? "me" : "rival");
  const said: string[] = [];
  for (let i = 0; i < d.logLen; i++) {
    const a = d.log[i] & 63;
    if (a >= ENVIDO) said.push(`${who(d.log[i] >> 6)}: ${[...CANTOS, ...ANSWERS][a - ENVIDO]}`);
  }
  const rondas = Array.from(d.results.slice(0, d.rondas), (w) =>
    w === me ? "won" : w === 1 - me ? "lost" : "parda",
  );
  return [
    `${d.mano === me ? "mano" : "pie"}, ${d.scores[me]}-${d.scores[1 - me]}, tanto ${tanto}`,
    rondas.length ? `rondas ${rondas.join(", ")}` : "",
    said.join(", "),
  ]
    .filter(Boolean)
    .join("; ");
}

/** What one run saw, by situation; several runs add up (`rankLeaks`). */
export type Seen = { cells: Map<string, Cell>; decisions: number; manos: number };

/** `chances[i]` is the bot's chance of the partido against `pool[i]`. */
export function findLeaks(
  spec: BotSpec,
  pool: BotSpec[],
  chances: Float64Array[],
  o: { manos: number; seed: number; minSeen?: number },
): Leaks {
  return rankLeaks([seeLeaks(spec, pool, chances, o)], o.minSeen);
}

/** Plays the manos and adds up what every move was worth in each situation. */
export function seeLeaks(
  spec: BotSpec,
  pool: BotSpec[],
  chances: Float64Array[],
  o: { manos: number; seed: number },
): Seen {
  const rng = new Rng(o.seed);
  const bot = build(spec);
  const rivals = pool.map((s) => build(s));
  const cards = new SmartBot({ lead1: "low", lead2: "low" });
  const obs = new Observation();
  const branchObs = new Observation();
  const branch = new Duel();
  const rivalView = new Duel();
  const cells = new Map<string, Cell>();
  let decisions = 0;
  let manos = 0;
  for (let g = 0; manos < o.manos; g++) {
    const me = g & 1;
    const against = (g >> 1) % rivals.length;
    const rival = rivals[against];
    const W = chances[against];
    const seats: Bot[] = me ? [rival, bot] : [bot, rival];
    for (const b of seats) b.reset?.();
    const p = new Partido(30, rng.int(2));
    while (!p.finished) {
      const d = p.deal(rng);
      manos++;
      let rivalTurn = false;
      while (!d.finished) {
        const seat = d.toAct;
        observe(d, seat, obs);
        if (seat !== me) {
          rivalView.copyFrom(d);
          rivalTurn = true;
          d.apply(rival.act(obs, rng));
          continue;
        }
        let mask = 0;
        for (let i = 0; i < obs.nLegal; i++) mask |= 1 << macroOf(obs.legal[i]);
        if (!(mask & (mask - 1))) {
          d.apply(bot.act(obs, rng));
          continue;
        }
        const worth = new Float64Array(MACROS);
        for (let m = 0; m < MACROS; m++) {
          if (!((mask >> m) & 1)) continue;
          branch.copyFrom(d).apply(actionFor(obs, m, cards));
          while (!branch.finished)
            branch.apply(seats[branch.toAct].act(observe(branch, branch.toAct, branchObs), rng));
          const mine = Math.min(30, d.scores[me] + branch.points[me]);
          const theirs = Math.min(30, d.scores[1 - me] + branch.points[1 - me]);
          worth[m] = W[(mine * 31 + theirs) * 2 + (d.mano !== me ? 0 : 1)];
        }
        // The rival last saw a replay: show it its last real turn again, for its memory.
        if (rivalTurn) rival.act(observe(rivalView, 1 - me, branchObs), rng);
        const action = bot.act(obs, rng);
        const tanto = obs.myTanto();
        const key = leakKey(d, me, obs);
        let c = cells.get(key);
        if (!c) {
          c = {
            n: [0, 0],
            chosen: [0, 0],
            worth: [new Float64Array(MACROS), new Float64Array(MACROS)],
            mask,
            example: describe(d, me, tanto),
          };
          cells.set(key, c);
        }
        const half = decisions++ & 1;
        c.n[half]++;
        c.chosen[half] += worth[macroOf(action)];
        for (let m = 0; m < MACROS; m++) c.worth[half][m] += worth[m];
        d.apply(action);
      }
      p.close();
    }
  }
  return { cells, decisions, manos };
}

/** The situations of several runs together, costliest first. */
export function rankLeaks(runs: Seen[], minSeen = 15): Leaks {
  const cells = new Map<string, Cell>();
  let decisions = 0;
  let manos = 0;
  for (const run of runs) {
    decisions += run.decisions;
    manos += run.manos;
    for (const [key, from] of run.cells) {
      const to = cells.get(key);
      if (!to) {
        cells.set(key, from);
        continue;
      }
      for (const h of [0, 1]) {
        to.n[h] += from.n[h];
        to.chosen[h] += from.chosen[h];
        for (let m = 0; m < MACROS; m++) to.worth[h][m] += from.worth[h][m];
      }
    }
  }
  const leaks: Leak[] = [];
  for (const [key, c] of cells) {
    if (Math.min(...c.n) < minSeen) continue;
    // Pick the best move on one half of the decisions and value it on the other, so a move
    // that was only lucky doesn't look like a leak.
    let loss = 0;
    const n = c.n[0] + c.n[1];
    const total = Float64Array.from(c.worth[0], (x, m) => x + c.worth[1][m]);
    const best = (w: Float64Array) => {
      let b = -1;
      for (let m = 0; m < MACROS; m++) if ((c.mask >> m) & 1 && (b < 0 || w[m] > w[b])) b = m;
      return b;
    };
    for (const h of [0, 1] as const) {
      const other = (1 - h) as 0 | 1;
      loss += (c.worth[other][best(c.worth[h])] - c.chosen[other]) / c.n[other] / 2;
    }
    leaks.push({ key, n, loss, better: MOVES[best(total)], example: c.example });
  }
  const seen = leaks.reduce((a, l) => a + l.n, 0);
  const lost = leaks.reduce((a, l) => a + l.n * Math.max(0, l.loss), 0);
  let [count, top] = [0, 0];
  for (const l of [...leaks].sort((a, b) => b.loss - a.loss)) {
    if (count + l.n > seen / 10) break;
    count += l.n;
    top += l.n * Math.max(0, l.loss);
  }
  leaks.sort((a, b) => b.n * b.loss - a.n * a.loss);
  return {
    manos,
    decisions,
    loss: seen ? leaks.reduce((a, l) => a + l.n * l.loss, 0) / seen : 0,
    topTenth: lost ? top / lost : 0,
    leaks,
  };
}

export function formatLeaks(r: Leaks, name: string, show = 15): string {
  const seen = r.leaks.reduce((a, l) => a + l.n, 0) || 1;
  const pct = (x: number, digits = 1) => `${(100 * x).toFixed(digits)}%`;
  return [
    `**${name}** loses ${pct(r.loss, 2)} of the partido per decision by its choices, over ${r.decisions.toLocaleString("en")} decisions (${r.manos.toLocaleString("en")} manos); the costliest tenth of them hold ${pct(r.topTenth, 0)} of it.`,
    "",
    "| Decisions | Lost each time | Better | Example |",
    "| --- | --- | --- | --- |",
    ...r.leaks
      .slice(0, show)
      .map((l) => `| ${pct(l.n / seen, 2)} | ${pct(l.loss)} | ${l.better} | ${l.example} |`),
  ].join("\n");
}
