/**
 * A `deep` bot with one of its habits switched off, to measure what that habit is worth
 * (`pnpm lab habits`): the net thinks as always and, only in the situations of the habit, a
 * rule changes its move. What is left of the difference on the same deals is the habit's.
 * Lab only, like `deepsearch`; the lessons of the champion's tier teach what it found.
 */

import { RANK } from "../sim/cards.ts";
import { ANSWERING, NOBODY, TIE } from "../sim/duel.ts";
import { register, type BotSpec, type Params } from "./bot.ts";
import { actionOf, DeepBot, DeepNet, DECK, NO_QUIERO, shapeOf, SLOTS } from "./deep.ts";
import type { Observation } from "./obs.ts";

const ENVIDO = SLOTS;
const REAL = SLOTS + 1;
const FALTA = SLOTS + 2;
const TRUCO = SLOTS + 3;
const QUIERO = SLOTS + 4;

/** Truco ranks where a card starts to be good: a false ancho, a 2 or a 3; and a top card. */
export const GOOD = 8;
export const TOP_CARD = 11;

/** A decision as the habits read it. */
export type Moment = {
  /** The net's move (`deep.ts`: a card's place, strongest first, or a call). */
  best: number;
  opener: boolean;
  /** My cards' truco ranks, strongest first. */
  ranks: number[];
  tally: number;
  /** The rounds so far, from my side: W won, L lost, P tie. */
  rounds: string;
  /** The rank of the rival's card on the table this round, 0 when I lead. */
  toBeat: number;
  /** What I have to answer, if anything. */
  answering: "envido" | "truco" | null;
  legal: Uint8Array;
};

export function momentOf(obs: Observation, bot: DeepBot): Moment {
  const d = obs.d;
  const me = obs.seat;
  const pending = d.phase === ANSWERING;
  return {
    best: bot.best(),
    opener: d.opener === me,
    ranks: Array.from(bot.slots)
      .filter((c) => c >= 0)
      .map((c) => RANK[c]),
    tally: obs.myTally(),
    rounds: Array.from(d.results.slice(0, d.rounds), (w) =>
      w === me ? "W" : w === TIE ? "P" : "L",
    ).join(""),
    toBeat: d.inRound === 1 ? RANK[d.played[d.rounds * 2]] : 0,
    answering: !pending ? null : d.envidoPending !== NOBODY ? "envido" : "truco",
    legal: bot.mask,
  };
}

/** A habit's rule: the move instead, "other" for the net's next choice once `not` is out, or
 * null to leave the net's move. */
type Rule = (m: Moment) => number | { not: number[] } | null;

const isCard = (move: number) => move < SLOTS;
/** The place of the first card of this rank: equal ranks are one move. */
const place = (m: Moment, rank: number) => m.ranks.indexOf(rank);
const lowest = (m: Moment) => place(m, m.ranks[m.ranks.length - 1]);
const leads = (m: Moment, rounds: string) =>
  isCard(m.best) && m.toBeat === 0 && m.rounds === rounds;
const losing = (m: Moment) => m.rounds.length === 2 && m.toBeat > m.ranks[0];

export const HABITS: Record<string, Rule> = {
  /** Never sings truco with nothing better than a 12, unless that card already wins. */
  bluff: (m) =>
    m.best === TRUCO &&
    m.answering !== "truco" &&
    m.ranks[0] < GOOD &&
    !(m.rounds.length === 2 && m.toBeat > 0 && m.ranks[0] > m.toBeat)
      ? { not: [TRUCO] }
      : null,
  /** Never sings truco in the last round once the rival's card beats its own. */
  lastBluff: (m) =>
    m.best === TRUCO && m.answering !== "truco" && losing(m) ? { not: [TRUCO] } : null,
  /** Refuses every first-round truco without a top card. */
  pay: (m) =>
    m.best === QUIERO && m.answering === "truco" && m.rounds === "" && m.ranks[0] < TOP_CARD
      ? NO_QUIERO
      : null,
  /** Accepts every first-round truco it would refuse. */
  fold: (m) =>
    (m.best === NO_QUIERO || m.best === DECK) && m.answering === "truco" && m.rounds === ""
      ? QUIERO
      : null,
  /** Always opens with its highest card, or its lowest. */
  leadHigh: (m) => (leads(m, "") ? 0 : null),
  leadLow: (m) => (leads(m, "") ? lowest(m) : null),
  /** After winning the first round, always leads its higher card, or its lower. */
  secondHigh: (m) => (leads(m, "W") ? 0 : null),
  secondLow: (m) => (leads(m, "W") ? lowest(m) : null),
  /** Wins the first round whenever it can, instead of tying it to keep a better card. */
  tie: (m) => {
    if (!isCard(m.best) || m.rounds !== "" || m.ranks[m.best] !== m.toBeat) return null;
    const winners = m.ranks.filter((r) => r > m.toBeat);
    return winners.length ? place(m, winners[winners.length - 1]) : null;
  },
  /** Never answers a truco with an envido. */
  envidoFirst: (m) =>
    m.answering === "truco" && m.best >= ENVIDO && m.best <= FALTA
      ? { not: [ENVIDO, REAL, FALTA] }
      : null,
  /** Sings envido where it sings real envido. */
  real: (m) => (m.best === REAL && m.legal[ENVIDO] ? ENVIDO : null),
  /** Leading with 27 or more, sings real envido at once instead of waiting for the rival. */
  wait: (m) =>
    isCard(m.best) && m.opener && m.answering === null && m.tally >= 27 && m.legal[REAL]
      ? REAL
      : null,
  /** Never folds. */
  deck: (m) => (m.best === DECK ? { not: [DECK] } : null),
  /** Sings truco as soon as it wins the first round with a top card left. */
  hide: (m) =>
    leads(m, "W") && m.ranks[0] >= TOP_CARD && m.legal[TRUCO] && m.answering === null
      ? TRUCO
      : null,
};

/** Forgets the rival every hand: a habit of memory, not of one move. */
export const MEMORY_HABIT = "memory";
export const HABIT_NAMES = [...Object.keys(HABITS), MEMORY_HABIT];

export class HabitBot extends DeepBot {
  private readonly habit: string;
  private key = -1;

  constructor(net: DeepNet, habit: string) {
    super(net);
    if (!HABIT_NAMES.includes(habit)) throw new Error(`habit: ${habit}`);
    this.habit = habit;
  }

  override act(obs: Observation): number {
    if (this.habit === MEMORY_HABIT) {
      const key = (obs.d.scores[0] * 64 + obs.d.scores[1]) * 2 + obs.d.opener;
      if (key !== this.key) this.recall.reset();
      this.key = key;
      return super.act(obs);
    }
    this.think(obs);
    const change = HABITS[this.habit](momentOf(obs, this));
    let move = this.best();
    if (typeof change === "number") move = this.mask[change] ? change : move;
    else if (change) {
      let next = -1;
      for (let a = 0; a < this.p.length; a++)
        if (this.mask[a] && !change.not.includes(a) && (next < 0 || this.p[a] > this.p[next]))
          next = a;
      if (next >= 0) move = next;
    }
    return actionOf(obs, move, this.slots);
  }
}

/** `base` (a deep BotSpec) without `habit`. */
export function without(base: BotSpec, habit: string): BotSpec {
  return { family: "habit", name: `no-${habit}`, params: { ...base.params, habit } };
}

register("habit", (params: Params) => {
  const net = DeepNet.parse(shapeOf(params), String(params.weights));
  return new HabitBot(net, String(params.habit));
});
