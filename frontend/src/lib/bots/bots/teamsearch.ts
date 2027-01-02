/**
 * The `team-search` family: a `team-deep` net that thinks before it plays. At a decision it isn't
 * sure of, it deals the hidden cards many times, keeps the deals in which the others would have
 * played as they did, plays every move out with the net in every seat, and moves the net's policy
 * toward what came out better, as `deepsearch.ts` does one against one.
 *
 * - A deal fits what is known: the tallies said (11.4, 11.5) and the signals this seat noticed, taken
 *   as true. The partners' cards are hidden too, unless the net sees them (`share`).
 * - A move is worth the chance of the match at the hand's end. `edge` says how much better than
 *   its rivals the net takes itself to be: at 0, even, it would gamble a match it is winning.
 */

import { DECK_SIZE, RANK } from "../sim/cards.ts";
import { isSignal, TeamTable } from "../sim/teamTable.ts";
import { Rng } from "../sim/rng.ts";
import { MOVES } from "./deep.ts";
import { GOOD_ENVIDO, observeTeam, registerTeam, SIGNAL_RANK, TeamObservation } from "./team.ts";
import type { TeamBot } from "./team.ts";
import type { Params } from "./bot.ts";
import { moveFor, teamActionOf, TeamDeepBot, teamParts } from "./teamdeep.ts";

/** The least tally a "good envido" shows (`liveLayer`). */
const GOOD_TALLY = 28;
/** Deals drawn for each one played out. */
const DRAWN = 4;

/** The chance of the match by the points each side has: between equals, or with `edge` for the
 * better side, which counts more the longer there is to go. */
export function matchChance(mine: number, theirs: number, target: number, edge: number): number {
  if (mine >= target) return 1;
  if (theirs >= target) return 0;
  const a = Math.sqrt(target - mine);
  const b = Math.sqrt(target - theirs);
  const long = Math.sqrt(Math.min(target - mine, target - theirs) / target);
  return 1 / (1 + Math.exp(-1.15 * (b - a) - edge * long));
}

export class TeamSearchBot implements TeamBot {
  readonly name = "team-search";
  readonly signal?: TeamBot["signal"];
  private readonly me: TeamDeepBot;
  /** Everybody else, about whom it remembers nothing. */
  private readonly them: TeamDeepBot;
  private readonly share: boolean;
  private readonly samples: number;
  private readonly eta: number;
  private readonly edge: number;
  private readonly sure: number;
  private readonly rng = new Rng(0);
  private readonly obs = new TeamObservation();
  private readonly sim = new TeamTable();
  private readonly worlds: TeamTable[];
  private readonly weights: Float64Array;
  private readonly deck = new Int8Array(DECK_SIZE);
  private readonly used = new Uint8Array(DECK_SIZE);

  constructor(params: Params) {
    const [net, layer] = teamParts(params);
    this.me = new TeamDeepBot(net, layer);
    this.them = new TeamDeepBot(net, layer);
    this.them.habits.live = false;
    this.share = Number(params.share ?? 0) === 1;
    this.samples = Number(params.samples ?? 16);
    this.eta = Number(params.eta ?? 10);
    this.edge = Number(params.edge ?? 1);
    this.sure = Number(params.sure ?? 0.97);
    this.worlds = Array.from({ length: this.samples * DRAWN }, () => new TeamTable());
    this.weights = new Float64Array(this.worlds.length);
    this.signal = this.me.signal;
  }

  reset(): void {
    this.me.reset();
  }

  act(obs: TeamObservation, rng: Rng): number {
    const { me, sim } = this;
    const signal = me.layer.send(obs, rng);
    if (signal >= 0) return signal;
    const n = me.think(obs);
    const best = me.best();
    const slots = me.slots.slice();
    if (n < 2 || this.eta === 0 || me.p[best] >= this.sure) return teamActionOf(obs, best, slots);
    const p = me.p.slice();
    const seed = rng.u32();
    this.rng.seed(seed);
    me.habits.live = false;
    let total = 0;
    for (let i = 0; i < this.worlds.length; i++) {
      this.deal(obs, this.worlds[i]);
      total += this.weights[i] = this.likelihood(obs, this.worlds[i]);
    }
    const worth = new Float64Array(MOVES);
    const team = obs.seat & 1;
    // Drawn by their weight, evenly spaced.
    let at = 0;
    let sum = this.weights[0];
    const start = this.rng.next();
    for (let k = 0; k < this.samples; k++) {
      const u = ((k + start) / this.samples) * total;
      while (sum < u && at < this.worlds.length - 1) sum += this.weights[++at];
      const luck = this.rng.u32();
      for (let a = 0; a < MOVES; a++) {
        if (p[a] < 0.01) continue;
        const m = sim.copyFrom(this.worlds[at]);
        // The same luck for every move.
        this.rng.seed(luck);
        m.rng = this.rng;
        m.apply(teamActionOf(obs, a, slots));
        while (!m.finished) {
          const seat = m.toAct;
          const bot = (seat & 1) === team ? me : this.them;
          m.apply(bot.act(observeTeam(m, seat, this.obs), this.rng));
        }
        worth[a] += matchChance(
          m.scores[team] + m.points[team],
          m.scores[1 - team] + m.points[1 - team],
          m.target,
          this.edge,
        );
      }
    }
    me.habits.live = true;
    let pick = best;
    let top = -Infinity;
    for (let a = 0; a < MOVES; a++) {
      if (p[a] < 0.01) continue;
      const v = Math.log(p[a]) + (this.eta * worth[a]) / this.samples;
      if (v > top) {
        top = v;
        pick = a;
      }
    }
    return teamActionOf(obs, pick, slots);
  }

  /** Whether the hand `m` gives `seat` fits what it said and what I saw it show. */
  private fits(obs: TeamObservation, m: TeamTable, seat: number): boolean {
    if (m.envidoDone && m.envidoAccepted) {
      const tally = m.tallyOf(seat);
      if (m.said[seat] >= 0) {
        if (tally !== m.said[seat]) return false;
      } else if (m.envidoTeam !== (seat & 1)) {
        let theirs = -1;
        for (let s = m.envidoTeam; s < m.players; s += 2) theirs = Math.max(theirs, m.said[s]);
        if (theirs >= 0 && tally > theirs) return false;
      }
    }
    for (let k = 0; k < obs.nSeen; k++) {
      if (obs.seenSeat[k] !== seat) continue;
      if (obs.seenSignal[k] === GOOD_ENVIDO) {
        if (m.tallyOf(seat) < GOOD_TALLY) return false;
        continue;
      }
      let has = false;
      for (let i = seat * 3; i < seat * 3 + 3; i++)
        if (RANK[m.dealt[i]] === SIGNAL_RANK[obs.seenSignal[k]]) has = true;
      if (!has) return false;
    }
    return true;
  }

  /** Fills `out` with the table as I see it and cards for everyone else. */
  private deal(obs: TeamObservation, out: TeamTable): void {
    const m = out.copyFrom(obs.m);
    const { deck, used, rng } = this;
    used.fill(0);
    for (let i = 0; i < m.players * 3; i++) if (m.dealt[i] >= 0) used[m.dealt[i]] = 1;
    if (this.share)
      for (let s = obs.seat & 1; s < m.players; s += 2) {
        if (s === obs.seat) continue;
        let k = s * 3;
        for (let i = s * 3; i < s * 3 + 3; i++) {
          if (m.dealt[i] >= 0) continue;
          while (k < s * 3 + 3 && obs.mateHand[k] < 0) k++;
          if (k >= s * 3 + 3) break;
          m.dealt[i] = m.hand[i] = obs.mateHand[k++];
          used[m.dealt[i]] = 1;
        }
      }
    let n = 0;
    for (let c = 0; c < DECK_SIZE; c++) if (!used[c]) deck[n++] = c;
    for (let j = 1; j < m.players; j++) {
      const s = (obs.seat + j) % m.players;
      const from = s * 3;
      let hidden = 0;
      for (let i = from; i < from + 3; i++) if (m.dealt[i] < 0) hidden++;
      if (!hidden) continue;
      const first = from + 3 - hidden;
      for (let tries = 0; tries < 200; tries++) {
        for (let h = 0; h < hidden; h++) {
          const j2 = h + rng.int(n - h);
          const c = deck[j2];
          deck[j2] = deck[h];
          deck[h] = c;
          m.dealt[first + h] = m.hand[first + h] = c;
        }
        if (this.fits(obs, m, s)) break;
      }
      // Those cards are out of the deck.
      for (let h = 0; h < hidden; h++) deck[h] = deck[--n];
    }
    // The signals I noticed, for my own later turns.
    for (let k = 0; k < obs.nSeen; k++) {
      m.seenBy[k] = obs.seat;
      m.seenSeat[k] = obs.seenSeat[k];
      m.seenSignal[k] = obs.seenSignal[k];
      m.seenRound[k] = obs.seenRound[k];
    }
    m.nSeen = obs.nSeen;
  }

  /** How likely the net would have played as the hidden seats did, with the cards of `w`. */
  private likelihood(obs: TeamObservation, w: TeamTable): number {
    const m = this.sim.copyFrom(w);
    m.deal(w.dealt, w.players, w.opener, w.scores[0], w.scores[1], w.target);
    m.falta = w.falta;
    m.noEnvido = w.noEnvido;
    m.nSeen = 0;
    m.logLen = 0;
    let weight = 1;
    const { them } = this;
    for (let i = 0; i < w.logLen; i++) {
      const seat = w.log[i] >> 6;
      const action = w.log[i] & 63;
      if (isSignal(action)) continue;
      const known = seat === obs.seat || (this.share && (seat & 1) === (obs.seat & 1));
      if (!known && m.toAct === seat) {
        const o = observeTeam(m, seat, this.obs);
        if (them.think(o) > 1) {
          const move = moveFor(action, them.slots);
          if (move >= 0) weight *= Math.max(them.p[move], 0.03);
        }
      }
      m.apply(action);
    }
    return weight;
  }
}

registerTeam("team-search", (params) => new TeamSearchBot(params));
