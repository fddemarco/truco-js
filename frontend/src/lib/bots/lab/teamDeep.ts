/**
 * Trains the `team-deep` family (`bots/teamdeep.ts`) with the 1 v 1 champion's method
 * (`deep.ts`, ADR 0020): imitate a teacher, then whole matches against a pool where every
 * legal move of a share of the decisions is played out on the same cards, each worth the
 * chance of the match at the hand's end against that rival. The passes over a batch, the
 * loss and the threads are `DeepTrainer`'s; this is the side that plays, on a `TeamTable`.
 *
 * What partners add:
 * - One net plays every seat of its team, and learns from all of them. A move is worth what it
 *   does for the team, its partners playing on by the same net.
 * - In a share of the matches (`mixed`) some of the team's seats go to a pool bot, since at
 *   the table a partner may be a person or another bot.
 * - In a share (`mute`) nobody can make signals, as at an interactive table.
 */

import type { Spec } from "@games/lab/game";
import type { BotSpec } from "../bots/bot.ts";
import { FALTA_ENVIDO } from "../sim/actions.ts";
import { DeepNet, DECK, MOVES } from "../bots/deep.ts";
import { layerOf, observeTeam, TeamObservation, type TeamBot } from "../bots/team.ts";
import { moveFor, teamActionOf, TeamDeepBot } from "../bots/teamdeep.ts";
import { isSignal, TeamTable, TeamTableMatch } from "../sim/teamTable.ts";
import { mix, Rng } from "../sim/rng.ts";
import {
  chance,
  copySparse,
  DeepTrainer,
  episodeGradient,
  HANDS,
  type Collected,
  type DeepJob,
  type DeepOptions,
  type Episode,
  type LossStats,
  type Step,
} from "./deep.ts";
import { specsOf } from "./teamTableGame.ts";
import { CELLS, chancesFrom, scoreCell, type Counts } from "./rl.ts";
import { buildLineup, TABLE, type Lineup } from "./team.ts";

export type TeamDeepOptions = DeepOptions & {
  players: number;
  /** The net sees its whole team's cards (`teamdeep.ts`). */
  share: boolean;
  /** The signal layer the net plays with. */
  layer: string;
  /** Share of matches with pool bots in some of the team's seats. */
  mixed: number;
  /** Share of matches at a table without signals. */
  mute: number;
  /** What losing a falta envido that was wanted costs besides its points: this much of the match
   * for a tally 33 below the rivals', in proportion. Points alone don't tell a coin flip with a
   * poor hand from a close loss. */
  faltaGap?: number;
  /** What a hand that swings the match costs, won or lost: this much of the square of the change in
   * the chance of winning it. So the net gambles the match only with an edge to pay for it, and
   * would rather win it little by little. */
  risk?: number;
};

export type TeamJob =
  | DeepJob
  /** Matches from random scores against pool bot `rival` (-1: itself), to count what each
   * hand gives. */
  | { do: "count"; rival: number; hands: number; seed: number };

type Tally = { counts: Counts[][]; all: Counts[] };

function tally(): Tally {
  return {
    counts: [0, 1].map(() => Array.from({ length: CELLS * CELLS }, () => new Map())),
    all: [new Map(), new Map()],
  };
}

/** How far below the rivals' best tally `team` was when it lost a falta envido that was wanted, from
 * 0 (a tie, or no such falta) to 1. */
export function faltaShort(m: TeamTable, team: number): number {
  if (!m.envidoDone || !m.envidoAccepted || m.envidoTeam === team) return 0;
  let falta = false;
  for (let i = 0; i < m.logLen; i++) if ((m.log[i] & 63) === FALTA_ENVIDO) falta = true;
  if (!falta) return 0;
  const best = [0, 0];
  for (let s = 0; s < m.players; s++) best[s & 1] = Math.max(best[s & 1], m.tallyOf(s));
  return Math.max(0, best[1 - team] - best[team]) / 33;
}

/** One thread's side. */
export class TeamHand {
  private o!: TeamDeepOptions;
  private net!: DeepNet;
  private avg!: DeepNet;
  private g!: Float32Array;
  private rng = new Rng(1);
  private readonly branchRng = new Rng(1);
  private pool: Lineup[] = [];
  private W!: Float64Array;
  private poolW: Float64Array[] = [];
  /** The net in each seat of the team, and in the rivals' when it plays itself. */
  private mine: TeamDeepBot[] = [];
  private twins: TeamDeepBot[] = [];
  private readonly obs = new TeamObservation();
  private readonly branchObs = new TeamObservation();
  private readonly branch = new TeamTable();
  private episodes: Episode[] = [];

  handle(job: TeamJob): unknown {
    // The trainer moves the weights between jobs.
    this.net?.changed();
    this.avg?.changed();
    switch (job.do) {
      case "start": {
        this.o = job.o as TeamDeepOptions;
        this.rng = new Rng(mix(job.o.seed, job.hand));
        this.net = new DeepNet(job.o.shape, new Float32Array(job.w));
        this.avg = new DeepNet(job.o.shape, new Float32Array(job.avg));
        this.g = new Float32Array(job.g);
        this.pool = job.o.pool.map((s) => buildLineup(specsOf(s)));
        const seat = () => new TeamDeepBot(this.net, layerOf(this.o.layer, {}));
        this.mine = Array.from({ length: this.o.players >> 1 }, seat);
        this.twins = Array.from({ length: this.o.players >> 1 }, seat);
        return null;
      }
      case "rivals":
        this.W = job.W;
        this.poolW = job.poolW;
        return null;
      case "count":
        return this.count(job.rival, job.hands, job.seed);
      case "imitate":
        return this.imitate(job.teacher, job.matches, job.noise);
      case "collect":
        return this.collect(job.matches, job.wins);
      case "gradient": {
        this.g.fill(0);
        const out: LossStats = { steps: 0, loss: 0, entropy: 0, kl: 0 };
        for (let i = 0; i < this.episodes.length; i++) {
          // Another split every pass.
          if (mix(i, job.epoch) % job.parts !== job.part) continue;
          episodeGradient(this.net, this.episodes[i], this.g, this.o, job.scale, this.avg, out);
        }
        this.net.settle(this.g);
        return out;
      }
    }
  }

  /** The bots by seat, team `team` (0 or 1) being `ours`; each lineup repeats if short. */
  private seat(team: number, ours: Lineup, theirs: Lineup): TeamBot[] {
    const seats: TeamBot[] = [];
    for (let s = 0; s < this.o.players; s++) {
      const from = (s & 1) === team ? ours : theirs;
      seats.push(from[(s >> 1) % from.length]);
    }
    for (const b of seats) b.reset?.();
    return seats;
  }

  private newMatch(rng: Rng, randomStart: number): TeamTableMatch {
    const p = new TeamTableMatch(this.o.players, 30, rng.int(this.o.players));
    if (rng.next() < randomStart) {
      p.score[0] = rng.int(30);
      p.score[1] = rng.int(30);
    }
    return p;
  }

  private deal(p: TeamTableMatch, rng: Rng, mute: boolean): TeamTable {
    const m = p.deal(rng);
    m.noticeP = TABLE.noticeP;
    m.leakQ = TABLE.leakQ;
    m.errorE = TABLE.errorE;
    m.signalsPerTurn = mute ? 0 : TABLE.signalsPerTurn;
    m.offTurn = false;
    return m;
  }

  private count(rival: number, hands: number, seed: number): Tally {
    const rng = new Rng(seed);
    const out = tally();
    const add = (to: Counts, key: number) => to.set(key, (to.get(key) ?? 0) + 1);
    const theirs = rival < 0 ? this.twins : this.pool[rival];
    for (let played = 0, g = 0; played < hands; g++) {
      const team = g & 1;
      const p = this.newMatch(rng, 1);
      const seats = this.seat(team, this.mine, theirs);
      while (!p.finished) {
        const m = this.deal(p, rng, rng.next() < this.o.mute);
        while (!m.finished) m.apply(seats[m.toAct].act(observeTeam(m, m.toAct, this.obs), rng));
        for (const us of rival < 0 ? [0, 1] : [team]) {
          const key = Math.min(m.points[us], 30) * 31 + Math.min(m.points[1 - us], 30);
          const opener = (m.opener & 1) === us ? 0 : 1;
          add(out.counts[opener][scoreCell(p.score[us], p.score[1 - us])], key);
          add(out.all[opener], key);
        }
        p.close();
        played++;
      }
    }
    return out;
  }

  /** The signals `bot` makes now, one by one. Returns the observation once it has none left. */
  private signal(m: TeamTable, bot: TeamDeepBot, rng: Rng): TeamObservation {
    for (;;) {
      const obs = observeTeam(m, m.toAct, this.obs);
      const signal = bot.layer.send(obs, rng);
      if (signal < 0) return obs;
      m.apply(signal);
    }
  }

  private imitate(spec: BotSpec, matches: number, noise: number): Collected {
    this.episodes = [];
    // One per seat, like everyone; their signals are already made when they are asked.
    const teachers = buildLineup(specsOf(spec).map(({ family, params }) => ({ family, params })));
    let steps = 0;
    let hands = 0;
    for (let i = 0; i < matches; i++) {
      const team = i & 1;
      const seats = this.seat(team, this.mine, this.pool[this.rng.int(this.pool.length)]);
      for (const t of teachers) t.reset?.();
      const p = this.newMatch(this.rng, this.o.randomStart);
      const mute = this.rng.next() < this.o.mute;
      const e: Episode = { tokens: [], steps: [] };
      while (!p.finished) {
        const m = this.deal(p, this.rng, mute);
        hands++;
        while (!m.finished) {
          const at = m.toAct;
          if ((at & 1) !== team) {
            m.apply(seats[at].act(observeTeam(m, at, this.obs), this.rng));
            continue;
          }
          const bot = seats[at] as TeamDeepBot;
          const obs = this.signal(m, bot, this.rng);
          const n = bot.think(obs);
          const teacher = teachers[(at >> 1) % teachers.length];
          if (teacher instanceof TeamDeepBot) {
            // Another net teaches how much it likes each move, not only the one it picks.
            teacher.think(obs);
            if (n > 1)
              e.steps.push({
                x: copySparse(bot.x),
                mask: bot.mask.slice(),
                seen: 0,
                target: teacher.p.slice(),
              });
            const move = n > 1 && this.rng.next() < noise ? this.randomMove(bot.mask, n) : -1;
            m.apply(teamActionOf(obs, move < 0 ? bot.best() : move, bot.slots));
            continue;
          }
          const action = teacher.act(obs, this.rng);
          let move = moveFor(action, bot.slots);
          // The teacher may go where the net can't: a signal of its own, a fold that loses all.
          if (isSignal(action) || move < 0 || !bot.mask[move]) move = bot.best();
          else if (n > 1) {
            const target = new Float32Array(MOVES);
            target[move] = 1;
            e.steps.push({ x: copySparse(bot.x), mask: bot.mask.slice(), seen: 0, target });
          }
          if (n > 1 && this.rng.next() < noise) move = this.randomMove(bot.mask, n);
          m.apply(teamActionOf(obs, move, bot.slots));
        }
        p.close();
      }
      steps += e.steps.length;
      this.episodes.push(e);
    }
    return { steps, sum: 0, squares: 0, hands, results: [] };
  }

  private randomMove(mask: Uint8Array, n: number): number {
    let k = this.rng.int(n);
    for (let a = 0; a < DECK; a++) if (mask[a] && k-- === 0) return a;
    return 0;
  }

  private sample(p: Float32Array): number {
    let u = this.rng.next();
    let last = 0;
    for (let a = 0; a < MOVES; a++) {
      if (p[a] <= 0) continue;
      last = a;
      u -= p[a];
      if (u <= 0) return a;
    }
    return last;
  }

  private drawPool(wins: number[]): number {
    const k = this.o.pfsp;
    const weight = (w: number) => (k ? (1 - w) ** k + 0.02 : 1);
    let u = this.rng.next() * wins.reduce((s, w) => s + weight(w), 0);
    for (let i = 0; i < wins.length; i++) {
      u -= weight(wins[i]);
      if (u <= 0) return i;
    }
    return wins.length - 1;
  }

  /** The team for one match: the net in every seat, or with a pool bot in all but one or
   * some of them. */
  private team(): Lineup {
    if (this.rng.next() >= this.o.mixed) return this.mine;
    const other = this.pool[this.rng.int(this.pool.length)];
    const keep = this.rng.int(this.mine.length);
    return this.mine.map((b, i) =>
      i === keep || (this.mine.length > 2 && this.rng.next() < 0.5) ? b : other[i % other.length],
    );
  }

  private collect(matches: number, wins: number[]): Collected {
    this.episodes = [];
    const out: Collected = { steps: 0, sum: 0, squares: 0, hands: 0, results: [] };
    const { o } = this;
    for (let i = 0; i < matches; i++) {
      const team = i & 1;
      const index = this.rng.next() < o.selfShare ? -1 : this.drawPool(wins);
      const ours = this.team();
      const seats = this.seat(team, ours, index < 0 ? this.twins : this.pool[index]);
      const W = index < 0 ? this.W : this.poolW[index];
      const p = this.newMatch(this.rng, o.randomStart);
      const mute = this.rng.next() < o.mute;
      const fresh = p.score[0] + p.score[1] === 0;
      const e: Episode = { tokens: [], steps: [] };
      while (!p.finished) {
        const m = this.deal(p, this.rng, mute);
        out.hands++;
        while (!m.finished) {
          const at = m.toAct;
          const bot = seats[at];
          if ((at & 1) !== team || !(bot instanceof TeamDeepBot)) {
            m.apply(bot.act(observeTeam(m, at, this.obs), this.rng));
            continue;
          }
          const obs = this.signal(m, bot, this.rng);
          const n = bot.think(obs);
          if (n < 2) {
            m.apply(teamActionOf(obs, bot.best(), bot.slots));
            continue;
          }
          const move = this.sample(bot.p);
          const slots = bot.slots.slice();
          if (this.rng.next() < o.replayShare) {
            const s: Step = {
              x: copySparse(bot.x),
              mask: bot.mask.slice(),
              seen: 0,
              was: bot.p.slice(),
            };
            s.gain = this.replays(m, team, seats, obs, s.mask, slots, W);
            for (let a = 0; a < MOVES; a++) {
              if (!s.mask[a]) continue;
              out.sum++;
              out.squares += s.gain[a] * s.gain[a];
            }
            out.steps++;
            e.steps.push(s);
          }
          m.apply(teamActionOf(obs, move, slots));
        }
        p.close();
      }
      // How often it wins from 0-0 with its own partners decides whom it meets more.
      if (index >= 0 && fresh && ours === this.mine)
        out.results.push([index, p.winner === team ? 1 : 0]);
      this.episodes.push(e);
    }
    return out;
  }

  /** What each legal move is worth above their mean: play it on the real cards, then the hand
   * out, every seat by its own policy, with the same randomness. */
  private replays(
    m: TeamTable,
    team: number,
    seats: TeamBot[],
    obs: TeamObservation,
    mask: Uint8Array,
    slots: Int8Array,
    W: Float64Array,
  ): Float32Array {
    const out = new Float32Array(MOVES);
    const seed = this.rng.u32();
    const { branch, branchRng, branchObs } = this;
    this.remember(false);
    const before = chance(W, m.scores[team], m.scores[1 - team], (m.opener & 1) === team);
    let mean = 0;
    let n = 0;
    for (let a = 0; a < MOVES; a++) {
      if (!mask[a]) continue;
      branch.copyFrom(m);
      branchRng.seed(seed);
      branch.rng = branchRng;
      branch.apply(teamActionOf(obs, a, slots));
      while (!branch.finished) {
        const at = branch.toAct;
        branch.apply(seats[at].act(observeTeam(branch, at, branchObs), branchRng));
      }
      out[a] = chance(
        W,
        m.scores[team] + branch.points[team],
        m.scores[1 - team] + branch.points[1 - team],
        (m.opener & 1) !== team,
      );
      if (this.o.risk) out[a] -= this.o.risk * (out[a] - before) ** 2;
      if (this.o.faltaGap) out[a] -= this.o.faltaGap * faltaShort(branch, team);
      mean += out[a];
      n++;
    }
    this.remember(true);
    mean /= n;
    for (let a = 0; a < MOVES; a++) if (mask[a]) out[a] -= mean;
    return out;
  }

  private remember(live: boolean): void {
    for (const b of this.mine) b.habits.live = live;
    for (const b of this.twins) b.habits.live = live;
  }
}

export class TeamDeepTrainer extends DeepTrainer {
  readonly team: TeamDeepOptions;

  constructor(o: TeamDeepOptions, init?: DeepNet) {
    super(o, init, new URL("./teamDeepWorker.ts", import.meta.url));
    this.team = o;
  }

  /** Measures the chances of the match against itself and each pool bot, by the net as it
   * plays now. */
  async price(hands: number, seed: number): Promise<void> {
    const tables: Float64Array[] = [];
    const rivals = [-1, ...this.o.pool.keys()];
    for (const rival of rivals) {
      const got = await this.each<Tally>(
        Array.from({ length: HANDS }, (_, hand) => ({
          do: "count",
          rival,
          hands: Math.ceil(hands / HANDS),
          seed: mix(seed, rival + 1, hand),
        })),
      );
      const sum = got[0];
      const into = (to: Counts, from: Counts) => {
        for (const [k, c] of from) to.set(k, (to.get(k) ?? 0) + c);
      };
      for (const t of got.slice(1)) {
        t.all.forEach((c, m) => into(sum.all[m], c));
        t.counts.forEach((cells, m) => cells.forEach((c, i) => into(sum.counts[m][i], c)));
      }
      tables.push(chancesFrom(sum.counts, sum.all));
    }
    await this.rivals(tables[0], tables.slice(1));
  }

  spec(name: string, averaged = true): Spec {
    return {
      family: "team-deep",
      name,
      params: {
        hidden: this.o.shape.hidden,
        ...(this.team.share && { share: 1 }),
        layer: this.team.layer,
        weights: (averaged ? this.avg : this.net).toString(),
      },
    };
  }
}
