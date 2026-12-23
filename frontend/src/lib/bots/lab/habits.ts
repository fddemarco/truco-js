/**
 * What the champion does and what it is worth, for the tutorial's champion lessons
 * (`pnpm lab habits`): each habit switched off (`bots/habits.ts`) and the partidos that loses,
 * against the table's bots and against stronger ones; and how often it makes each move in the
 * situations the lessons teach. Written to `tutorial/habits.json`, which the lessons' charts
 * draw and their tests check the text against.
 */

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { evaluate } from "@juegos/lab/eval";
import type { Pool } from "@juegos/lab/pool";
import { build, type BotSpec } from "../bots/bot.ts";
import { DeepBot, DeepNet, MAZO, shapeOf, SLOTS } from "../bots/deep.ts";
import { BRAVA, GOOD, HABIT_NAMES, momentOf, without, type Moment } from "../bots/habits.ts";
import "../bots/index.ts";
import { Observation, observe } from "../bots/obs.ts";
import { MAZO as GO, NO_QUIERO } from "../sim/actions.ts";
import { Partido } from "../sim/partido.ts";
import { Rng } from "../sim/rng.ts";
import type { Habits, Rate, RivalRow, Worth } from "../../tutorial/habits.ts";
import { nameOf } from "./catalog.ts";

export const HABITS_PATH = fileURLToPath(new URL("../../tutorial/habits.json", import.meta.url));

/** The table's bots (`PICKS` in roster.ts) that aren't the champion or random moves. */
export const TABLE_RIVALS = [
  "odds2-pool-1",
  "scorekeeper",
  "remador",
  "codicioso",
  "zorro",
  "mirror",
  "sheriff",
  "mentiroso",
  "maniac",
  "envidioso",
];

const TRUCO = SLOTS + 3;
const QUIERO = SLOTS + 4;
const weak = (m: Moment) => m.ranks[0] < GOOD;
const opening = (m: Moment) =>
  m.rondas === "" && m.toBeat === 0 && m.answering === null && m.ranks.length === 3;

/** The lessons' situations: when each counts, and the move it counts. */
export const RATES: Record<string, [when: (m: Moment) => boolean, does: (m: Moment) => boolean]> = {
  /** Leading with a brava in hand: it plays another card. */
  hidesBrava: [
    (m) => opening(m) && m.best < SLOTS && m.ranks[0] >= BRAVA && m.ranks[1] < BRAVA,
    (m) => m.ranks[m.best] < BRAVA,
  ],
  /** Leading with one card above two low ones (7 falso or less), no brava: the high one. */
  leadsOnlyCard: [
    (m) => opening(m) && m.best < SLOTS && m.ranks[0] < BRAVA && m.ranks[0] >= 5 && m.ranks[1] <= 4,
    (m) => m.best === 0,
  ],
  /** Leading with a 2 or a 3 and two figuras: a figura. */
  leadsMiddle: [
    (m) =>
      opening(m) &&
      m.best < SLOTS &&
      (m.ranks[0] === 9 || m.ranks[0] === 10) &&
      m.ranks[1] < GOOD &&
      m.ranks[2] >= 5,
    (m) => m.best === 1,
  ],
  /** Second in the first ronda, able to win and not to tie: the cheapest winner. */
  cheapestWinner: [
    (m) =>
      m.rondas === "" &&
      m.toBeat > 0 &&
      m.best < SLOTS &&
      m.ranks[0] > m.toBeat &&
      !m.ranks.includes(m.toBeat),
    (m) => m.ranks[m.best] === Math.min(...m.ranks.filter((r) => r > m.toBeat)),
  ],
  /** The same able to tie as well, with a brava: it ties. */
  tiesWithBrava: [
    (m) =>
      m.rondas === "" &&
      m.toBeat > 0 &&
      m.best < SLOTS &&
      m.ranks[0] >= BRAVA &&
      m.ranks[0] > m.toBeat &&
      m.ranks.includes(m.toBeat),
    (m) => m.ranks[m.best] === m.toBeat,
  ],
  /** Won the first, a brava and a low card left, truco not sung: plays the low one. */
  baits: [
    (m) =>
      m.rondas === "W" &&
      m.toBeat === 0 &&
      m.answering === null &&
      m.ranks[0] >= BRAVA &&
      m.ranks[1] <= 4 &&
      m.legal[TRUCO] === 1,
    (m) => m.best === 1,
  ],
  /** Won the first, a brava and a good card left: sings truco. */
  singsTwoGood: [
    (m) =>
      m.rondas === "W" &&
      m.toBeat === 0 &&
      m.answering === null &&
      m.ranks[0] >= BRAVA &&
      m.ranks[1] >= GOOD &&
      m.legal[TRUCO] === 1,
    (m) => m.best === TRUCO,
  ],
  /** Mano, tanto under 20 and nothing above a 7 falso but one figura: the mazo. */
  foldsWeak: [
    (m) => opening(m) && m.mano && m.tanto < 20 && weak(m) && m.ranks[1] <= 4,
    (m) => m.best === MAZO,
  ],
  /** Pie with 27 or more and nothing sung: real envido. */
  realAsPie: [
    (m) =>
      !m.mano &&
      m.rondas === "" &&
      m.toBeat > 0 &&
      m.answering === null &&
      m.tanto >= 27 &&
      m.legal[SLOTS + 1] === 1,
    (m) => m.best === SLOTS + 1,
  ],
  /** Mano with 31 or more and nothing sung: it doesn't sing the envido. */
  waitsAsMano: [
    (m) => opening(m) && m.mano && m.tanto >= 31 && m.legal[SLOTS] === 1,
    (m) => m.best < SLOTS || m.best === TRUCO,
  ],
  /** Sung truco with the envido open and a tanto under 20: envido. */
  envidoFirstLow: [
    (m) => m.answering === "truco" && m.legal[SLOTS] === 1 && m.tanto < 20,
    (m) => m.best === SLOTS,
  ],
  /** The same with 24 or more. */
  envidoFirstHigh: [
    (m) => m.answering === "truco" && m.legal[SLOTS] === 1 && m.tanto >= 24,
    (m) => m.best >= SLOTS && m.best < TRUCO,
  ],
  /** Last ronda, the rival's card beats mine, no truco sung: truco. */
  lastBluff: [
    (m) =>
      m.rondas.length === 2 &&
      m.toBeat > m.ranks[0] &&
      m.answering === null &&
      m.legal[TRUCO] === 1,
    (m) => m.best === TRUCO,
  ],
};

class Counter {
  seen = 0;
  yes = 0;
  add(hit: boolean): void {
    this.seen++;
    if (hit) this.yes++;
  }
  get rate(): Rate {
    return { seen: this.seen, share: this.seen ? Number((this.yes / this.seen).toFixed(3)) : 0 };
  }
}

/** Plays the bot against each rival and counts its moves in the lessons' situations. */
export function countRates(
  spec: BotSpec,
  rivals: BotSpec[],
  partidos: number,
  seed: number,
): Pick<Habits, "rates" | "rivals"> {
  const params = spec.params ?? {};
  const bot = new DeepBot(DeepNet.parse(shapeOf(params), String(params.weights)));
  const total = Object.fromEntries(Object.keys(RATES).map((k) => [k, new Counter()]));
  const rows: Record<string, RivalRow> = {};
  const obs = new Observation();
  for (const [r, rivalSpec] of rivals.entries()) {
    const rival = build(rivalSpec);
    const bluff = new Counter();
    const refuses = new Counter();
    const pays = new Counter();
    for (let g = 0; g < partidos; g++) {
      const rng = new Rng(seed + r * 1_000_000 + g);
      const me = g & 1;
      const p = new Partido(30, (g >> 1) & 1);
      bot.reset();
      rival.reset?.();
      while (!p.finished) {
        const d = p.deal(rng);
        let bluffed = false;
        while (!d.finished) {
          const seat = d.toAct;
          observe(d, seat, obs);
          if (seat !== me) {
            const action = rival.act(obs, rng);
            if (bluffed) refuses.add(action === NO_QUIERO || action === GO);
            bluffed = false;
            d.apply(action);
            continue;
          }
          const fresh = d.trucoLevel === 0;
          const action = bot.act(obs);
          const m = momentOf(obs, bot);
          for (const [name, [when, does]] of Object.entries(RATES)) {
            if (name === "lastBluff" && !fresh) continue;
            if (when(m)) total[name].add(does(m));
          }
          if (fresh && RATES.lastBluff[0](m)) {
            bluffed = RATES.lastBluff[1](m);
            bluff.add(bluffed);
          }
          if (
            m.answering === "truco" &&
            d.trucoLevel === 1 &&
            m.rondas === "" &&
            m.ranks[0] >= GOOD &&
            m.ranks[0] < BRAVA &&
            m.ranks[1] < GOOD &&
            !m.legal[SLOTS]
          )
            pays.add(m.best === QUIERO || m.best === TRUCO);
          d.apply(action);
        }
        p.close();
      }
    }
    rows[nameOf(rivalSpec)] = { bluff: bluff.rate, refuses: refuses.rate, pays: pays.rate };
  }
  return {
    rates: Object.fromEntries(Object.entries(total).map(([k, c]) => [k, c.rate])),
    rivals: rows,
  };
}

/** Everything the lessons say of the champion, measured on fresh deals. */
export async function measure(
  bot: BotSpec,
  table: BotSpec[],
  strong: BotSpec[],
  o: { units: number; partidos: number; seed: number },
  workers: Pool,
  log: (line: string) => void = () => {},
): Promise<Habits> {
  const worth: Record<string, Worth> = {};
  const wins = { table: 0, strong: 0 };
  // A unit scores -1 to 1: half of it, in points of a hundred, is partidos won.
  const points = (x: number) => Number((x * 50).toFixed(1));
  for (const habit of HABIT_NAMES) {
    const row: Partial<Worth> = {};
    for (const [group, rivals] of [["table", table] as const, ["strong", strong] as const]) {
      const r = await evaluate(
        {
          cand: without(bot, habit),
          base: bot,
          pool: rivals,
          metric: "partido",
          seed: o.seed,
          target: 30,
          ladder: [o.units],
          minEffect: 0,
        },
        workers,
      );
      row[group] = [points(-r.overall.diff!.mean), points(r.overall.diff!.ci)];
      wins[group] = Number(((r.overall.base!.mean + 1) * 50).toFixed(1));
    }
    worth[habit] = row as Worth;
    log(`${habit}: ${row.table!.join(" +/- ")} table, ${row.strong!.join(" +/- ")} strong`);
  }
  return {
    bot: nameOf(bot),
    units: o.units,
    partidos: o.partidos * table.length,
    wins,
    worth,
    ...countRates(bot, table, o.partidos, o.seed),
  };
}

export function format(h: Habits): string {
  const pct = (r: Rate) => `${(r.share * 100).toFixed(0)}% of ${r.seen.toLocaleString("en")}`;
  const lost = ([mean, ci]: [number, number]) => `${mean.toFixed(1)} +/- ${ci.toFixed(1)}`;
  return [
    `${h.bot} wins ${h.wins.table}% against the table's bots and ${h.wins.strong}% against the stronger ones. Partidos of a hundred it loses with a habit switched off, ${h.units.toLocaleString("en")} duplicate partido pairs per rival:`,
    "",
    "| Without | Table's bots | Stronger bots |",
    "| --- | --- | --- |",
    ...Object.entries(h.worth)
      .sort((a, b) => b[1].table[0] - a[1].table[0])
      .map(([name, w]) => `| ${name} | ${lost(w.table)} | ${lost(w.strong)} |`),
    "",
    `How often it makes the move, over ${h.partidos.toLocaleString("en")} partidos against the table's bots (\`RATES\` in lab/habits.ts):`,
    "",
    "| Situation | Does it |",
    "| --- | --- |",
    ...Object.entries(h.rates).map(([name, r]) => `| ${name} | ${pct(r)} |`),
    "",
    "By rival: how often it bluffs a lost last ronda, how often that rival refuses there, and how often it accepts a first-ronda truco with one good card:",
    "",
    "| Rival | Bluffs | Refuses | Accepts |",
    "| --- | --- | --- | --- |",
    ...Object.entries(h.rivals).map(
      ([name, r]) => `| ${name} | ${pct(r.bluff)} | ${pct(r.refuses)} | ${pct(r.pays)} |`,
    ),
  ].join("\n");
}

export function write(h: Habits): void {
  writeFileSync(HABITS_PATH, `${JSON.stringify(h, null, 2)}\n`);
}
