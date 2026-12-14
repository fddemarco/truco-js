/**
 * MCCFR (external sampling, regret matching+, linear averaging) on the 1v1 mano in the
 * abstraction of `bots/cfr.ts`. Each iteration deals random cards at a random score and walks
 * the tree once per player: every move of the traverser, one sampled move of the rival. The
 * payoff is the change in the chance of winning the partido (`partidoChances`, a table by
 * score), so the score shapes the strategy. Writes `cfr.json` with the average strategy.
 */

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { actionOf, infoKey, legalMacros, type CfrTable } from "../bots/cfr.ts";
import { MAX_LEGAL } from "../sim/actions.ts";
import { Duel } from "../sim/duel.ts";
import { Partido } from "../sim/partido.ts";
import { Rng } from "../sim/rng.ts";

export const CFR_PATH = fileURLToPath(new URL("../cfr.json", import.meta.url));

type Node = { regret: Float32Array; avg: Float32Array; visits: number };

export class Mccfr {
  readonly nodes = new Map<string, Node>();
  private readonly rng: Rng;
  private readonly W: Float64Array;
  private readonly stack: Duel[] = Array.from({ length: 40 }, () => new Duel());
  private readonly legal = new Int8Array(MAX_LEGAL);
  iterations = 0;

  constructor(W: Float64Array, seed: number) {
    this.W = W;
    this.rng = new Rng(seed);
  }

  private chance(me: number, them: number, mano: boolean): number {
    return this.W[(Math.min(30, me) * 31 + Math.min(30, them)) * 2 + (mano ? 0 : 1)];
  }

  /** The traverser's payoff at the end of the mano: 4 x the change in P(win the partido). */
  private payoff(d: Duel, p: number, s0: number[]): number {
    const before = this.chance(s0[p], s0[1 - p], d.mano === p);
    const after = this.chance(d.liveScore(p), d.liveScore(1 - p), d.mano !== p);
    return 4 * (after - before);
  }

  private node(key: string, n: number): Node {
    let x = this.nodes.get(key);
    if (!x) {
      x = { regret: new Float32Array(n), avg: new Float32Array(n), visits: 0 };
      this.nodes.set(key, x);
    }
    return x;
  }

  private strategy(x: Node, out: Float64Array, n: number): void {
    let pos = 0;
    for (let i = 0; i < n; i++) pos += Math.max(0, x.regret[i]);
    for (let i = 0; i < n; i++) out[i] = pos > 0 ? Math.max(0, x.regret[i]) / pos : 1 / n;
  }

  private walk(depth: number, p: number, s0: number[]): number {
    const d = this.stack[depth];
    if (d.finished) return this.payoff(d, p, s0);
    const seat = d.toAct;
    const nLegal = d.legal(this.legal);
    const macros: number[] = [];
    const n = legalMacros(d, seat, this.legal, nLegal, macros);
    const key = infoKey(d, seat);
    const x = this.node(key, n);
    const sigma = new Float64Array(n);
    this.strategy(x, sigma, n);
    const next = this.stack[depth + 1];
    if (seat === p) {
      x.visits++;
      const u = new Float64Array(n);
      let v = 0;
      for (let i = 0; i < n; i++) {
        next.copyFrom(d);
        next.apply(actionOf(d, seat, macros[i]));
        u[i] = this.walk(depth + 1, p, s0);
        v += sigma[i] * u[i];
      }
      for (let i = 0; i < n; i++) x.regret[i] = Math.max(0, x.regret[i] + u[i] - v); // RM+
      return v;
    }
    // The rival: add to its average strategy (linear weights) and sample one move.
    for (let i = 0; i < n; i++) x.avg[i] += this.iterations * sigma[i];
    let r = this.rng.next();
    let pick = n - 1;
    for (let i = 0; i < n; i++) {
      r -= sigma[i];
      if (r <= 0) {
        pick = i;
        break;
      }
    }
    next.copyFrom(d);
    next.apply(actionOf(d, seat, macros[pick]));
    return this.walk(depth + 1, p, s0);
  }

  run(iterations: number): void {
    const part = new Partido(30, 0);
    for (let t = 0; t < iterations; t++) {
      this.iterations++;
      part.dealer = this.rng.int(2);
      part.score[0] = this.rng.int(30);
      part.score[1] = this.rng.int(30);
      const d = part.deal(this.rng);
      const s0 = [part.score[0], part.score[1]];
      for (let p = 0; p < 2; p++) {
        this.stack[0].copyFrom(d);
        this.walk(0, p, s0);
      }
    }
  }

  /** The average strategy of info sets the traverser visited at least `minVisits` times. */
  table(minVisits: number): CfrTable {
    const sets: Record<string, number[]> = {};
    for (const [k, x] of this.nodes) {
      if (x.visits < minVisits) continue;
      const z = x.avg.reduce((a, b) => a + b, 0);
      if (z <= 0) continue;
      sets[k] = Array.from(x.avg, (a) => Math.round((100 * a) / z));
    }
    return {
      meta: { iterations: this.iterations, infosets: Object.keys(sets).length, minVisits },
      sets,
    };
  }
}

export function writeCfr(t: CfrTable): void {
  writeFileSync(CFR_PATH, JSON.stringify(t) + "\n");
}
