/**
 * The lab for team bots (2 v 2 and 3 v 3, `sim/mesa.ts`, `bots/team.ts`): duplicate partidos,
 * paired evaluation over a pool and Elo for a team format. Single-threaded: the team sim is
 * fast and the bots are cheap.
 *
 * A duplicate unit plays the same deals twice with the teams swapped: in one partido bot A
 * holds the even seats (team 0), in the other the odd ones. The cards of the k-th mano come
 * from a stream keyed by (seed, unit, k), so both partidos see the same deals as far as they
 * both go; señas and the bots' own draws have their own streams.
 *
 * A team is a lineup: `a+b` (2 v 2) or `a+b+c` (3 v 3) puts a different bot in each seat of the
 * team, so mixed-strength teams (strong with weak, and so on) are measured, not just three of
 * a kind; a single name fills every seat. Each lineup member plays from its own seat, and the
 * mano rotates, so each plays from every position. A bot name is a `TEAM_BOTS` entry, a
 * `<core>@<layer>` composition (`local-sheriff@lean`: a threshold baseline as the core and a
 * seña layer of `LAYERS`), or `family:k=v,...`.
 */

import {
  buildTeam,
  layerNames,
  observeTeam,
  TeamObservation,
  type TeamBot,
  type TeamSpec,
} from "../bots/team.ts";
import "../bots/planner.ts";
import "../bots/teamdeep.ts";
import { BASELINES, SAVED } from "./catalog.ts";
import { labName, TEAM_CORES, TEAM_LAYERS, teamKey } from "../teamCatalog.ts";
import { expected, fit, tierOf } from "@juegos/lab/elo";
import { isSena, Mesa, MesaPartido, SENA } from "../sim/mesa.ts";
import { mix, Rng } from "../sim/rng.ts";
import { existsSync, readFileSync } from "node:fs";
import type { Params } from "../bots/bot.ts";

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
  // One planner over all the team's cards (bots/planner.ts): the coordination gap's bound.
  planner: { family: "planner", params: { samples: 64 } },
  "planner-solo": { family: "planner", params: { samples: 64, share: 0 } },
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

/** Threshold cores that bet unlike the presets, to train and test nets against (`local-<name>`):
 * the 1 v 1 lab found that a net loses to whoever it never met (notes 0064, 0090). */
const SPARRING: Record<string, Params> = {
  // Everything sung, everything paid.
  maniac: {
    card_order: "cheapest_winner",
    envido_sing: "always",
    envido_accept: "always",
    envido_raise_threshold: 27,
    truco_sing: "always",
    truco_accept: "always",
    truco_raise_threshold: 11,
  },
  // Falta envido at every chance.
  faltero: {
    card_order: "cheapest_winner",
    envido_sing: "always",
    envido_call: "falta_envido",
    envido_accept_threshold: 27,
    truco_accept_threshold: 8,
    truco_raise_threshold: 13,
  },
  shover: {
    card_order: "cheapest_winner",
    envido_sing_threshold: 20,
    envido_call: "real_envido",
    envido_raise_threshold: 27,
    truco_sing_threshold: 10,
    truco_raise_threshold: 12,
  },
  // Never opens the truco: waits to raise.
  callado: {
    card_order: "cheapest_winner",
    envido_accept_threshold: 24,
    envido_raise_threshold: 28,
    truco_sing: "never",
    truco_accept_threshold: 6,
    truco_raise_threshold: 11,
  },
  farolero: {
    card_order: "cheapest_winner",
    envido_sing_threshold: 23,
    envido_accept_threshold: 25,
    truco_accept_threshold: 6,
    truco_raise_threshold: 13,
    bluff: 0.35,
  },
  // Tuned one against one (note 0001).
  tuned: JSON.parse(readFileSync(`${SAVED}threshold-tuned-1.json`, "utf8")).params,
};

/** The cores by name: `team-random`, `local` (the default thresholds), `local-<baseline>` and
 * `local-<sparring>`. */
function coreSpec(name: string): Record<string, number | string | null> {
  if (name === "team-random") return { core: "team-random" };
  if (name === "local") return { core: "team-local" };
  const sparring = SPARRING[name.replace(/^local-/, "")];
  if (sparring) return { core: "team-local", ...sparring };
  const b = BASELINES.find((x) => x.family === "threshold" && `local-${x.name}` === name);
  if (!b) throw new Error(`unknown team core: ${name}`);
  return { core: "team-local", ...(b.params ?? {}) };
}

export function resolveTeam(name: string): TeamSpec {
  if (TEAM_BOTS[name]) return { ...TEAM_BOTS[name], name };
  if (name.includes("@") && !name.startsWith("{")) {
    const [core, layer] = name.split("@");
    return { family: "composed", name, params: { ...coreSpec(core), layer } };
  }
  if (name.startsWith("{")) return JSON.parse(name);
  if (existsSync(`${SAVED}${name}.json`))
    return { name, ...JSON.parse(readFileSync(`${SAVED}${name}.json`, "utf8")) };
  const [family, rest] = name.split(":", 2);
  const params: Record<string, number | string | null> = {};
  for (const kv of rest ? rest.split(",") : []) {
    const [k, v] = kv.split("=");
    params[k] = Number.isNaN(Number(v)) ? v : Number(v);
  }
  return { family, name, params };
}

/** The table's seña odds (strict mode: `GameConfig.sena_notice_p`, `sena_leak_q`,
 * `sena_error_e`), for experiments on what coordination leaks and how noise hurts it. */
export const TABLE = { noticeP: 0.8, leakQ: 0.15, errorE: 0, senasPerTurn: 3, offTurn: false };

/** A team: one bot per seat of the team, in seat order (or one bot for every seat). */
export type Lineup = TeamBot[];

/** The lineup's names (`a+b+c`) as specs. */
export function lineupSpecs(name: string): TeamSpec[] {
  return name.split("+").map(resolveTeam);
}

/** A lineup of fresh bots: each seat its own instance. */
export function buildLineup(name: string | TeamSpec[]): Lineup {
  return (typeof name === "string" ? lineupSpecs(name) : name).map(buildTeam);
}

function lineupOf(x: TeamBot | Lineup): Lineup {
  return Array.isArray(x) ? x : [x];
}

/** One partido: team t's k-th seat (seats t, t + 2, t + 4) is played by `teams[t][k]` (the
 * lineup repeats if it is shorter). Returns the winning team. */
export function playPartido(
  teams: [TeamBot | Lineup, TeamBot | Lineup],
  players: number,
  seed: number,
  unit: number,
  game: number,
  target = 30,
  table = TABLE,
): { winner: number; score: [number, number] } {
  const p = new MesaPartido(players, target, unit % players);
  const obs = new TeamObservation();
  const botRng = [new Rng(mix(seed, unit, game, 1)), new Rng(mix(seed, unit, game, 2))];
  const senaRng = new Rng(mix(seed, unit, game, 3));
  const lineups = [lineupOf(teams[0]), lineupOf(teams[1])];
  const seats: TeamBot[] = [];
  for (let s = 0; s < players; s++) {
    const l = lineups[s & 1];
    seats.push(l[(s >> 1) % l.length]);
  }
  for (const l of lineups) for (const b of l) b.reset?.();
  while (!p.finished) {
    const m = p.deal(new Rng(mix(seed, unit, p.manos, 0)));
    m.rng = senaRng;
    m.noticeP = table.noticeP;
    m.leakQ = table.leakQ;
    m.errorE = table.errorE;
    m.senasPerTurn = table.senasPerTurn;
    m.offTurn = table.offTurn;
    if (m.offTurn) offTurnSenas(m, seats, obs, botRng);
    while (!m.finished) {
      const seat = m.toAct;
      const a = seats[seat].act(observeTeam(m, seat, obs), botRng[seat & 1]);
      m.apply(a);
      // After each move of the game, the others may make señas (the seat to act signals
      // with its own moves).
      if (m.offTurn && !isSena(a) && !m.finished) offTurnSenas(m, seats, obs, botRng);
    }
    p.close();
  }
  return { winner: p.winner, score: [p.score[0], p.score[1]] };
}

/** Off-turn señas: every other active seat, in order from the seat to act, makes the señas
 * it wants (up to the table's limit). */
function offTurnSenas(m: Mesa, seats: TeamBot[], obs: TeamObservation, rng: Rng[]): void {
  for (let k = 1; k < m.players; k++) {
    const seat = (m.toAct + k) % m.players;
    const bot = seats[seat];
    if (!bot.signal) continue;
    while (m.canSignalOffTurn(seat)) {
      const s = bot.signal(observeTeam(m, seat, obs), rng[seat & 1]);
      if (s < 0) break;
      m.signalFrom(seat, s - SENA);
    }
  }
}

/** A duplicate unit: A's partidos won (0, 1 or 2) over the two team assignments. */
export function playUnit(
  a: TeamBot | Lineup,
  b: TeamBot | Lineup,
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
  cand: TeamSpec | TeamSpec[],
  base: TeamSpec | TeamSpec[],
  pool: (TeamSpec | TeamSpec[])[],
  players: number,
  units: number,
  seed: number,
): { matchups: Matchup[]; pool: Matchup } {
  const matchups: Matchup[] = [];
  const all: number[] = [];
  for (const opp of pool) {
    const c = specsLineup(cand);
    const b = specsLineup(base);
    const o = specsLineup(opp);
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
      opponent: lineupName(opp),
      cand: cw / (2 * units),
      base: bw / (2 * units),
      ...meanCi(diffs),
    });
  }
  const c = matchups.reduce((s, x) => s + x.cand, 0) / matchups.length;
  const b = matchups.reduce((s, x) => s + x.base, 0) / matchups.length;
  return { matchups, pool: { opponent: "pool", cand: c, base: b, ...meanCi(all) } };
}

function specsLineup(x: TeamSpec | TeamSpec[]): Lineup {
  return (Array.isArray(x) ? x : [x]).map(buildTeam);
}

function lineupName(x: TeamSpec | TeamSpec[]): string {
  return (Array.isArray(x) ? x : [x]).map((s) => s.name ?? s.family).join("+");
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
  const specs = names.map(lineupSpecs);
  const n = specs.length;
  const wins = specs.map(() => new Array(n).fill(0));
  const games = specs.map(() => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = buildLineup(specs[i]);
      const b = buildLineup(specs[j]);
      for (let u = 0; u < units; u++) {
        const w = playUnit(a, b, players, mix(seed, i, j), u);
        wins[i][j] += w;
        wins[j][i] += 2 - w;
        games[i][j] += 2;
        games[j][i] += 2;
      }
    }
  }
  const anchor = names.includes("team-random") ? "team-random" : names[0];
  const rated = fit(names, wins, games, { name: anchor, rating: 1000 });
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
  return `Elo from a round robin of ${n} team bots, ${players === 4 ? "2 v 2" : "3 v 3"}: ${units.toLocaleString("en")} duplicate partido pairs per matchup, seed ${seed}. Anchored on ${anchor} = 1000. Elo's predicted win rate is off by ${((100 * miss) / pairs).toFixed(1)} points on average.\n\n| # | Bot | Elo | +/- | Tier | Won |\n| --- | --- | --- | --- | --- | --- |\n${rows.join("\n")}`;
}

/** Every team bot a table offers (`teamCatalog.ts`), rated by a round robin: Elo, its error
 * and tier by `team:<core>@<layer>`, anchored on random cards alone (team-random) = 1000. */
export function teamRoster(
  players: number,
  units: number,
  seed: number,
): Record<string, { elo: number; error: number; tier: string }> {
  const combos = TEAM_CORES.flatMap((c) => TEAM_LAYERS.map((l) => [c.key, l.key] as const));
  const names = combos.map(([c, l]) => labName(c, l));
  const specs = names.map(lineupSpecs);
  const n = specs.length;
  const wins = specs.map(() => new Array(n).fill(0));
  const games = specs.map(() => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = buildLineup(specs[i]);
      const b = buildLineup(specs[j]);
      for (let u = 0; u < units; u++) {
        const w = playUnit(a, b, players, mix(seed, i, j), u);
        wins[i][j] += w;
        wins[j][i] += 2 - w;
        games[i][j] += 2;
        games[j][i] += 2;
      }
    }
  }
  const rated = fit(names, wins, games, { name: labName("random", "alone"), rating: 1000 });
  return Object.fromEntries(
    combos.map(([c, l], i) => [
      teamKey(c, l),
      {
        elo: Math.round(rated[i].rating),
        error: Math.round(rated[i].error),
        tier: tierOf(rated[i].rating),
      },
    ]),
  );
}

/** The seña grids: log (1, 2, 4 ... 64%) and linear (0, 10 ... 100%). */
export const GRIDS: Record<string, number[]> = {
  log: [0.01, 0.02, 0.04, 0.08, 0.16, 0.32, 0.64],
  linear: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1],
};

/** A paired comparison for the sweep: `cand` and `base` lineups, each against `opp`. */
export type Comparison = { cand: string; base: string; opp: string };

/** Transmission error (rows) by leak (columns): for each cell, each comparison's paired
 * difference in partidos won (cand minus base, both against opp, on the same units). The
 * table's notice chance stays at `TABLE.noticeP`. */
export function senaSweep(
  comparisons: Comparison[],
  grid: number[],
  players: number,
  units: number,
  seed: number,
): string {
  const saved = { ...TABLE };
  const out: string[] = [];
  const cells = comparisons.map(() => grid.map(() => grid.map(() => ({ diff: 0, ci: 0 }))));
  for (let i = 0; i < grid.length; i++) {
    for (let j = 0; j < grid.length; j++) {
      TABLE.errorE = grid[i];
      TABLE.leakQ = grid[j];
      comparisons.forEach((c, k) => {
        const r = evaluateTeam(
          lineupSpecs(c.cand),
          lineupSpecs(c.base),
          [lineupSpecs(c.opp)],
          players,
          units,
          seed,
        );
        cells[k][i][j] = { diff: r.pool.diff, ci: r.pool.ci };
      });
    }
  }
  Object.assign(TABLE, saved);
  const pc = (x: number) => `${Math.round(100 * x)}%`;
  comparisons.forEach((c, k) => {
    const all = cells[k].flat();
    const ci = all.reduce((s, x) => s + x.ci, 0) / all.length;
    out.push(
      `**${c.cand} minus ${c.base}, both against ${c.opp}** (points of partidos won; rows: transmission error e, columns: leak q; notice p = ${pc(TABLE.noticeP)}; 95% interval about +/- ${(100 * ci).toFixed(1)}; * marks a cell outside it)\n`,
    );
    out.push(`| e \\ q | ${grid.map(pc).join(" | ")} |`);
    out.push(`| --- | ${grid.map(() => "---").join(" | ")} |`);
    for (let i = 0; i < grid.length; i++) {
      const row = cells[k][i].map(
        (x) =>
          `${x.diff >= 0 ? "+" : ""}${(100 * x.diff).toFixed(1)}${Math.abs(x.diff) > x.ci ? "*" : ""}`,
      );
      out.push(`| ${pc(grid[i])} | ${row.join(" | ")} |`);
    }
    out.push("");
  });
  return `${units.toLocaleString("en")} duplicate partido pairs per cell and comparison, ${players === 4 ? "2 v 2" : "3 v 3"}, seed ${seed}.\n\n${out.join("\n")}`;
}

/** The coordination gap: each seña layer on one core, and the clique oracle (every teammate
 * sees the team's cards), against the same core playing alone, paired over `pool`. A layer's
 * share is how much of the oracle's gain over playing alone it reaches. */
export function coordinationGap(
  core: string,
  layers: string[],
  pool: TeamSpec[][],
  players: number,
  units: number,
  seed: number,
  bound = "oracle",
): string {
  const base = lineupSpecs(`${core}@alone`);
  // The bound: a seña layer (the clique oracle) or a whole team bot (the joint planner).
  const team = (layer: string) =>
    layerNames().includes(layer) ? lineupSpecs(`${core}@${layer}`) : lineupSpecs(layer);
  const rows = [bound, ...layers].map((layer) => {
    const r = evaluateTeam(team(layer), base, pool, players, units, seed);
    return { layer, diff: r.pool.diff, ci: r.pool.ci };
  });
  const gap = rows[0].diff;
  const lines = rows.map(
    (r) =>
      `| ${r.layer} | ${signed(r.diff)} +/- ${(100 * r.ci).toFixed(1)} | ${Math.round((100 * r.diff) / gap)}% |`,
  );
  return `**Coordination gap, ${players === 4 ? "2 v 2" : "3 v 3"}, core ${core}: the ${bound === "oracle" ? "clique oracle" : bound} wins ${signed(gap)} of partidos over the same core playing alone.** Each layer's gain over playing alone and its share of that gap, paired over a pool of ${pool.length} teams (${pool.map(lineupName).join(", ")}), ${units.toLocaleString("en")} duplicate partido pairs per opponent, seed ${seed}.\n\n| Layer | Over alone | Share of the gap |\n| --- | --- | --- |\n${lines.join("\n")}`;
}
