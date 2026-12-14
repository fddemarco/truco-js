/**
 * The lab for team bots (2 v 2 and 3 v 3, `sim/mesa.ts`, `bots/team.ts`): duplicate partidos,
 * paired evaluation over a pool and Elo for a team format. Single-threaded: the team sim is
 * fast and the bots are cheap.
 *
 * A duplicate unit plays the same deals twice with the teams swapped: in one partido bot A
 * holds the even seats (team 0), in the other the odd ones. The cards of the k-th mano come
 * from a stream keyed by (seed, unit, k), so both partidos see the same deals as far as they
 * both go; señas and the bots' own draws have their own streams.
 */

import {
  buildTeam,
  observeTeam,
  TeamObservation,
  type TeamBot,
  type TeamSpec,
} from "../bots/team.ts";
import { BASELINES } from "./catalog.ts";
import { expected, fit, tierOf } from "../elo.ts";
import { MesaPartido } from "../sim/mesa.ts";
import { mix, Rng } from "../sim/rng.ts";

/** Team bots by name: the baselines and the socio's ablations. */
export const TEAM_BOTS: Record<string, TeamSpec> = {
  "team-random": { family: "team-random" },
  // The threshold baselines (the server's presets and the lab's styles), each seat alone.
  ...Object.fromEntries(
    BASELINES.filter((b) => b.family === "threshold").map((b) => [
      `local-${b.name}`,
      { family: "team-local", params: b.params ?? {} },
    ]),
  ),
  socio: { family: "socio" },
  "socio-mute": { family: "socio", params: { signal: 0 } },
  "socio-deaf": { family: "socio", params: { read: 0 } },
  "socio-blind": { family: "socio", params: { spy: 0 } },
  "socio-nocover": { family: "socio", params: { cover: 0 } },
  "socio-alone": { family: "socio", params: { signal: 0, read: 0, spy: 0, cover: 0 } },
  // The socio on the best local bot's thresholds.
  "socio-sheriff": {
    family: "socio",
    params: BASELINES.find((b) => b.name === "sheriff")?.params ?? {},
  },
};

export function resolveTeam(name: string): TeamSpec {
  if (TEAM_BOTS[name]) return { ...TEAM_BOTS[name], name };
  if (name.startsWith("{")) return JSON.parse(name);
  const [family, rest] = name.split(":", 2);
  const params: Record<string, number | string | null> = {};
  for (const kv of rest ? rest.split(",") : []) {
    const [k, v] = kv.split("=");
    params[k] = Number.isNaN(Number(v)) ? v : Number(v);
  }
  return { family, name, params };
}

/** The table's seña odds (strict mode: `GameConfig.sena_notice_p` / `sena_leak_q`), for
 * experiments on what coordination leaks. */
export const TABLE = { noticeP: 0.8, leakQ: 0.15 };

/** One partido: `bots[t]` plays every seat of team t. Returns the winning team. */
export function playPartido(
  bots: [TeamBot, TeamBot],
  players: number,
  seed: number,
  unit: number,
  game: number,
  target = 30,
): { winner: number; score: [number, number] } {
  const p = new MesaPartido(players, target, unit % players);
  const obs = new TeamObservation();
  const botRng = [new Rng(mix(seed, unit, game, 1)), new Rng(mix(seed, unit, game, 2))];
  const senaRng = new Rng(mix(seed, unit, game, 3));
  bots[0].reset?.();
  bots[1].reset?.();
  while (!p.finished) {
    const m = p.deal(new Rng(mix(seed, unit, p.manos, 0)));
    m.rng = senaRng;
    m.noticeP = TABLE.noticeP;
    m.leakQ = TABLE.leakQ;
    while (!m.finished) {
      const seat = m.toAct;
      const t = seat & 1;
      m.apply(bots[t].act(observeTeam(m, seat, obs), botRng[t]));
    }
    p.close();
  }
  return { winner: p.winner, score: [p.score[0], p.score[1]] };
}

/** A duplicate unit: A's partidos won (0, 1 or 2) over the two team assignments. */
export function playUnit(
  a: TeamBot,
  b: TeamBot,
  players: number,
  seed: number,
  unit: number,
): number {
  const g0 = playPartido([a, b], players, seed, unit, 0);
  const g1 = playPartido([b, a], players, seed, unit, 1);
  return (g0.winner === 0 ? 1 : 0) + (g1.winner === 1 ? 1 : 0);
}

export type Matchup = { opponent: string; cand: number; base: number; diff: number; ci: number };

/** Candidate vs baseline over a pool: each against every opponent on the same units, paired
 * by unit. Rates are partidos won; `diff` and its 95% interval in points of win rate. */
export function evaluateTeam(
  cand: TeamSpec,
  base: TeamSpec,
  pool: TeamSpec[],
  players: number,
  units: number,
  seed: number,
): { matchups: Matchup[]; pool: Matchup } {
  const matchups: Matchup[] = [];
  const all: number[] = [];
  for (const opp of pool) {
    const c = buildTeam(cand);
    const b = buildTeam(base);
    const o = buildTeam(opp);
    const diffs: number[] = [];
    let cw = 0;
    let bw = 0;
    for (let u = 0; u < units; u++) {
      const x = playUnit(c, o, players, seed, u);
      const y = playUnit(b, o, players, seed, u);
      cw += x;
      bw += y;
      diffs.push((x - y) / 2);
    }
    all.push(...diffs);
    matchups.push({
      opponent: opp.name ?? opp.family,
      cand: cw / (2 * units),
      base: bw / (2 * units),
      ...meanCi(diffs),
    });
  }
  const c = matchups.reduce((s, x) => s + x.cand, 0) / matchups.length;
  const b = matchups.reduce((s, x) => s + x.base, 0) / matchups.length;
  return { matchups, pool: { opponent: "pool", cand: c, base: b, ...meanCi(all) } };
}

function meanCi(xs: number[]): { diff: number; ci: number } {
  const n = xs.length;
  const mean = xs.reduce((s, x) => s + x, 0) / n;
  const v = xs.reduce((s, x) => s + (x - mean) ** 2, 0) / Math.max(1, n - 1);
  return { diff: mean, ci: 1.96 * Math.sqrt(v / n) };
}

const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
const signed = (x: number) => `${x >= 0 ? "+" : ""}${(100 * x).toFixed(1)}%`;

export function formatEval(
  candName: string,
  baseName: string,
  r: ReturnType<typeof evaluateTeam>,
  players: number,
  units: number,
  seed: number,
): string {
  const head = `**${candName} vs ${baseName} (${players === 4 ? "2 v 2" : "3 v 3"}): ${signed(r.pool.diff)} +/- ${(100 * r.pool.ci).toFixed(1)}**, partidos won, paired over the pool\n\n${units.toLocaleString("en")} duplicate partido pairs per opponent, seed ${seed}.\n`;
  const rows = [...r.matchups, r.pool].map(
    (x) =>
      `| ${x.opponent} | ${pct(x.cand)} | ${pct(x.base)} | ${signed(x.diff)} +/- ${(100 * x.ci).toFixed(1)} |`,
  );
  return `${head}\n| Opponent | ${candName} | ${baseName} | Difference |\n| --- | --- | --- | --- |\n${rows.join("\n")}`;
}

/** Elo for a team format: a round robin of duplicate units between every pair. */
export function teamElo(names: string[], players: number, units: number, seed: number): string {
  const specs = names.map(resolveTeam);
  const n = specs.length;
  const wins = specs.map(() => new Array(n).fill(0));
  const games = specs.map(() => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = buildTeam(specs[i]);
      const b = buildTeam(specs[j]);
      for (let u = 0; u < units; u++) {
        const w = playUnit(a, b, players, mix(seed, i, j), u);
        wins[i][j] += w;
        wins[j][i] += 2 - w;
        games[i][j] += 2;
        games[j][i] += 2;
      }
    }
  }
  const rated = fit(names, wins, games, { name: "team-random", rating: 1000 });
  const order = rated.map((r, i) => ({ ...r, i })).sort((a, b) => b.rating - a.rating);
  const rows = order.map(
    (r, k) =>
      `| ${k + 1} | ${r.name} | ${Math.round(r.rating)} | ${Math.round(r.error)} | ${tierOf(r.rating)} | ${pct(wins[r.i].reduce((s, x) => s + x, 0) / games[r.i].reduce((s, x) => s + x, 0))} |`,
  );
  let miss = 0;
  let pairs = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      miss += Math.abs(expected(rated[i].rating, rated[j].rating) - wins[i][j] / games[i][j]);
      pairs++;
    }
  }
  return `Elo from a round robin of ${n} team bots, ${players === 4 ? "2 v 2" : "3 v 3"}: ${units.toLocaleString("en")} duplicate partido pairs per matchup, seed ${seed}. Anchored on team-random = 1000. Elo's predicted win rate is off by ${((100 * miss) / pairs).toFixed(1)} points on average.\n\n| # | Bot | Elo | +/- | Tier | Won |\n| --- | --- | --- | --- | --- | --- |\n${rows.join("\n")}`;
}
