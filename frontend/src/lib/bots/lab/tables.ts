/**
 * Writes `tables.json`, the win-chance tables of `bots/odds.ts`: random deals played out with
 * random card play (or the smart bot's, `--policy smart`) and no calls; at every turn, each seat's keys are counted with
 * whether that seat won the envido and the hand.
 */

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Match } from "../sim/match.ts";
import { Rng } from "../sim/rng.ts";
import { envidoKeys, envidoKeys2, trucoKeys, trucoKeys2, type Tables } from "../bots/odds.ts";
import { build, type BotSpec } from "../bots/bot.ts";
import "../bots/index.ts";
import { Duel, NOBODY, PLAYING } from "../sim/duel.ts";
import { Observation, observe } from "../bots/obs.ts";
import { SmartBot } from "../bots/smart.ts";

export const TABLES_PATH = fileURLToPath(new URL("../tables.json", import.meta.url));

/** Card play only: the champion's card rules, never singing. */
const CARDS_ONLY = { envido_sing_threshold: 99, truco_sing_threshold: 99, bluff: 0, lead1: "low" };

/** Random card play, no calls: the tables as pure statistics of the deal. */
const RANDOM_CARDS = {
  act(obs: Observation, rng: Rng): number {
    let n = 0;
    for (let i = 0; i < obs.nLegal; i++) if (obs.legal[i] < 40) n++;
    let k = rng.int(n);
    for (let i = 0; i < obs.nLegal; i++) if (obs.legal[i] < 40 && k-- === 0) return obs.legal[i];
    return obs.legal[0];
  },
};

/** `policy` plays the cards: "random" (pure statistics, the default) or "smart" (the champion's card rules). */
export function buildTables(
  deals: number,
  seed: number,
  minSamples: number,
  policy = "random",
): Tables {
  const rng = new Rng(seed);
  const bot = policy === "smart" ? new SmartBot(CARDS_ONLY) : RANDOM_CARDS;
  const obs = new Observation();
  const envido = new Map<string, [number, number]>();
  const truco = new Map<string, [number, number]>();
  const count = (m: Map<string, [number, number]>, k: string, won: boolean) => {
    const c = m.get(k);
    if (c) {
      c[0] += won ? 1 : 0;
      c[1]++;
    } else m.set(k, [won ? 1 : 0, 1]);
  };
  const p = new Match(30, 0);
  const seen: string[][] = [[], []];
  const envidoSeen: string[][] = [[], []];
  for (let i = 0; i < deals; i++) {
    p.dealer = i & 1;
    const d = p.deal(rng);
    const tally = [d.tallyOf(0), d.tallyOf(1)];
    for (let s = 0; s < 2; s++) {
      seen[s].length = 0;
      envidoSeen[s].length = 0;
    }
    while (!d.finished) {
      for (let s = 0; s < 2; s++) {
        seen[s].push(...trucoKeys(d, s));
        if (d.rounds === 0) envidoSeen[s].push(...envidoKeys(d, s, tally[s]));
      }
      const seat = d.toAct;
      d.apply(bot.act(observe(d, seat, obs), rng));
    }
    const envidoWinner = tally[1 - d.opener] > tally[d.opener] ? 1 - d.opener : d.opener;
    for (let s = 0; s < 2; s++) {
      for (const k of new Set(seen[s])) count(truco, k, d.winner === s);
      for (const k of new Set(envidoSeen[s])) count(envido, k, envidoWinner === s);
    }
  }
  const out = (m: Map<string, [number, number]>) =>
    Object.fromEntries(
      [...m]
        .filter(([, [, n]]) => n >= minSamples)
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([k, [w, n]]) => [k, Math.round((w / n) * 1000) / 1000]),
    );
  return { meta: { deals, seed, minSamples, policy }, envido: out(envido), truco: out(truco) };
}

export function writeTables(t: Tables, path = TABLES_PATH): void {
  writeFileSync(path, JSON.stringify(t) + "\n");
}

export const TABLES2_PATH = fileURLToPath(new URL("../tables2.json", import.meta.url));

/**
 * The v2 tables: deals played with calls by bots drawn from `specs` for each seat, each seat's v2 keys (the
 * rival's calls so far + the v1 key) counted at every turn. The envido outcome is the tallies;
 * the truco outcome is who would win the rounds from that point with the cards-only play, so a
 * hand ended by a fold still counts what the cards would have done.
 */
export function buildTables2(
  deals: number,
  seed: number,
  minSamples: number,
  specs: BotSpec[],
): Tables {
  const rng = new Rng(seed);
  const all = specs.map((s) => build(s));
  const bots = [all[0], all[0]];
  const cardsOnly = new SmartBot(CARDS_ONLY);
  const obs = new Observation();
  const showdown = new Duel();
  const envido = new Map<string, [number, number]>();
  const truco = new Map<string, [number, number]>();
  const count = (m: Map<string, [number, number]>, k: string, won: boolean) => {
    const c = m.get(k);
    if (c) {
      c[0] += won ? 1 : 0;
      c[1]++;
    } else m.set(k, [won ? 1 : 0, 1]);
  };
  const p = new Match(30, 0);
  for (let i = 0; i < deals; i++) {
    p.dealer = i & 1;
    // A score from the match's range, so score play shows up in what the rival sings.
    p.score[0] = rng.int(28);
    p.score[1] = rng.int(28);
    bots[0] = all[rng.int(all.length)];
    bots[1] = all[rng.int(all.length)];
    const d = p.deal(rng);
    const tally = [d.tallyOf(0), d.tallyOf(1)];
    const envidoWinner = tally[1 - d.opener] > tally[d.opener] ? 1 - d.opener : d.opener;
    while (!d.finished) {
      // Who would win the rounds from here, cards only.
      const sd = showdown.copyFrom(d);
      sd.envidoPending = sd.trucoPending = NOBODY;
      sd.phase = PLAYING;
      sd.target = 999;
      while (!sd.finished) sd.apply(cardsOnly.cardFor(observe(sd, sd.toAct, obs)));
      for (let s = 0; s < 2; s++) {
        for (const k of new Set(trucoKeys2(d, s))) count(truco, k, sd.winner === s);
        if (d.rounds === 0) {
          for (const k of new Set(envidoKeys2(d, s, tally[s])))
            count(envido, k, envidoWinner === s);
        }
      }
      const seat = d.toAct;
      d.apply(bots[seat].act(observe(d, seat, obs), rng));
    }
  }
  const out = (m: Map<string, [number, number]>) =>
    Object.fromEntries(
      [...m]
        .filter(([, [, n]]) => n >= minSamples)
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([k, [w, n]]) => [k, Math.round((w / n) * 1000) / 1000]),
    );
  return { meta: { deals, seed, minSamples }, envido: out(envido), truco: out(truco) };
}

export function writeTables2(t: Tables): void {
  writeFileSync(TABLES2_PATH, JSON.stringify(t) + "\n");
}
