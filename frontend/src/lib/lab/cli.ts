/**
 * The bot lab's command line for the card games other than truco (escoba, chinchón), over the
 * `@juegos/lab` engine:
 *
 *   pnpm games-lab <game> bots                          the baselines and saved bots
 *   pnpm games-lab <game> eval <cand> [--vs <base>]     paired against the pool, up a ladder
 *   pnpm games-lab <game> tune <space> [--slug name]    cross-entropy, then a replay on a fresh
 *                                                       seed; the best are saved as bots
 *   pnpm games-lab <game> elo [--units 400]             round robin of every bot, Elo anchored on
 *                                                       random = 1000, into the game's roster.json
 *
 * A bot is a baseline's name, a saved bot's (`<game>/lab/notebook/bots/<name>.json`), inline
 * JSON or `family:key=value,...`. Common flags: --metric, --target, --seed, --pool a,b,
 * --workers n. Plain Node TypeScript.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DEFAULT_LADDER, evaluate, format } from "@juegos/lab/eval";
import type { Spec } from "@juegos/lab/game";
import { Pool } from "@juegos/lab/pool";
import { misfits, roundRobin, type Ratings } from "@juegos/lab/ratings";
import { tune, type Space } from "@juegos/lab/tune";
import { LAB_GAMES, type LabEntry } from "./games.ts";

function parse(argv: string[]): { pos: string[]; flags: Record<string, string> } {
  const pos: string[] = [];
  const flags: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) flags[argv[i].slice(2)] = argv[++i] ?? "";
    else pos.push(argv[i]);
  }
  return { pos, flags };
}

const savedDir = (e: LabEntry) => fileURLToPath(new URL("notebook/bots/", e.dir));
const nameOf = (e: LabEntry, s: Spec) => e.game.name(s);

/** Every saved bot of a game, named by its file. */
function saved(e: LabEntry): Spec[] {
  const dir = savedDir(e);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => ({ name: f.slice(0, -5), ...JSON.parse(readFileSync(dir + f, "utf8")) }));
}

function resolve(e: LabEntry, arg: string): Spec {
  if (e.baselines[arg]) return e.baselines[arg];
  const file = `${savedDir(e)}${arg}.json`;
  if (existsSync(file)) return { name: arg, ...JSON.parse(readFileSync(file, "utf8")) };
  if (arg.startsWith("{")) return JSON.parse(arg);
  if (arg.endsWith(".json")) return JSON.parse(readFileSync(arg, "utf8"));
  const [family, rest] = arg.split(":", 2);
  const params: Record<string, number | string | null> = {};
  for (const kv of rest ? rest.split(",") : []) {
    const [k, v] = kv.split("=");
    params[k] = Number.isNaN(Number(v)) ? v : Number(v);
  }
  return { family, name: arg, params };
}

/** The default pool: the baselines (but the slow ones) and every saved bot. */
function defaultPool(e: LabEntry): Spec[] {
  return [...Object.values(e.baselines), ...saved(e)].filter((b) => !e.slow.includes(b.family));
}

function poolOf(e: LabEntry, f: Record<string, string>, leave: Spec[]): Spec[] {
  const names = new Set(leave.map((s) => nameOf(e, s)));
  const all = f.pool ? f.pool.split(",").map((a) => resolve(e, a)) : defaultPool(e);
  return all.filter((b) => !names.has(nameOf(e, b)));
}

const common = (e: LabEntry, f: Record<string, string>) => ({
  metric: f.metric ?? "partida",
  seed: Number(f.seed ?? 1),
  target: Number(f.target ?? e.target),
});

async function evalCommand(e: LabEntry, pos: string[], f: Record<string, string>): Promise<void> {
  const cand = resolve(e, pos[0]);
  const base = f.vs ? resolve(e, f.vs) : undefined;
  const workers = new Pool(e.game, f.workers ? Number(f.workers) : undefined);
  try {
    const report = await evaluate(
      {
        cand,
        base,
        pool: poolOf(e, f, base ? [cand, base] : [cand]),
        ...common(e, f),
        ladder: f.ladder ? f.ladder.split(",").map(Number) : DEFAULT_LADDER,
        minEffect: Number(f["min-effect"] ?? 0.01),
      },
      workers,
      (r) => console.log(`${r.units} units: ${format(r, e.game).split("\n")[0]}`),
    );
    console.log(`\n${format(report, e.game)}`);
  } finally {
    await workers.close();
  }
}

async function tuneCommand(e: LabEntry, pos: string[], f: Record<string, string>): Promise<void> {
  const path = existsSync(pos[0]) ? pos[0] : fileURLToPath(new URL(`spaces/${pos[0]}.json`, e.dir));
  const space: Space = JSON.parse(readFileSync(path, "utf8"));
  const slug = f.slug ?? `${nameOf(e, space.bot)}-tuned`;
  const pool = poolOf(e, f, [space.bot]);
  const { metric, seed, target } = common(e, f);
  const workers = new Pool(e.game, f.workers ? Number(f.workers) : undefined);
  try {
    const trials = await tune(
      {
        space,
        pool,
        metric,
        seed,
        target,
        units: Number(f.units ?? 400),
        population: Number(f.population ?? 24),
        generations: Number(f.generations ?? 6),
      },
      workers,
      (g, best) =>
        console.log(
          `generation ${g + 1}: best ${best.score.toFixed(4)} ${JSON.stringify(best.params)}`,
        ),
    );
    // Only the replay on a fresh seed counts: tuning overfits its own seeds.
    mkdirSync(savedDir(e), { recursive: true });
    const best = [...trials].sort((a, b) => b.score - a.score).slice(0, Number(f.validate ?? 3));
    for (const [i, t] of best.entries()) {
      const cand = {
        ...space.bot,
        name: `${slug}-${i + 1}`,
        params: { ...space.bot.params, ...t.params },
      };
      const report = await evaluate(
        {
          cand,
          base: space.bot,
          pool,
          metric,
          seed: seed + 1000,
          target,
          ladder: f.ladder ? f.ladder.split(",").map(Number) : [2_000, 10_000],
          minEffect: 0.01,
        },
        workers,
      );
      const text = format(report, e.game);
      console.log(
        `\n### ${cand.name} (tuning score ${t.score.toFixed(4)})\n${JSON.stringify(t.params)}\n${text}`,
      );
      const gain = report.overall.diff;
      if (!gain || gain.mean > 0) {
        writeFileSync(
          `${savedDir(e)}${cand.name}.json`,
          JSON.stringify({ family: cand.family, params: cand.params }, null, 2) + "\n",
        );
        console.log(`saved ${cand.name}`);
      } else console.log(`not saved: no better than ${nameOf(e, space.bot)} on a fresh seed`);
    }
  } finally {
    await workers.close();
  }
}

/** The ratings as markdown: the table, then the matchups Elo explains worst. */
function markdown(e: LabEntry, r: Ratings): string {
  const rows = r.bots.map(
    (b) =>
      `| ${b.name} | ${Math.round(b.rating)} | ±${Math.round(b.error)} | ${b.tier} | \`${JSON.stringify(b.spec.params ?? {})}\` |`,
  );
  return [
    `# ${e.game.id}: Elo ratings`,
    "",
    `Round robin, ${r.meta.units} duplicate units a pair (seed ${r.meta.seed}, target ${r.meta.target}),`,
    `${Math.round(r.meta.seconds)} s. Anchored on random = 1000. \`pnpm games-lab ${e.game.id} elo\` rewrites it.`,
    "",
    "| Bot | Elo | ± | Tier | Params |",
    "| --- | --- | --- | --- | --- |",
    ...rows,
    "",
    "## Misfits",
    "",
    ...misfits(r),
    "",
  ].join("\n");
}

async function eloCommand(e: LabEntry, f: Record<string, string>): Promise<void> {
  const bots = f.bots
    ? f.bots.split(",").map((a) => resolve(e, a))
    : [...Object.values(e.baselines), ...saved(e)];
  const workers = new Pool(e.game, f.workers ? Number(f.workers) : undefined);
  try {
    const { seed, target } = common(e, f);
    const ratings = await roundRobin(
      bots,
      {
        metric: f.metric ?? "partida",
        units: Number(f.units ?? 400),
        seed,
        target,
        slow: bots.filter((b) => e.slow.includes(b.family)).map((b) => nameOf(e, b)),
        slowUnits: Number(f["slow-units"] ?? 60),
      },
      workers,
    );
    const text = markdown(e, ratings);
    console.log(text);
    if (f.bots) return; // a partial field: printed, never the roster
    writeFileSync(fileURLToPath(new URL("ratings.md", e.dir)), text);
    const roster = ratings.bots.map((b) => ({
      name: b.name,
      spec: b.spec,
      elo: Math.round(b.rating),
      error: Math.round(b.error),
      tier: b.tier,
    }));
    writeFileSync(
      e.roster,
      JSON.stringify({ units: ratings.meta.units, bots: roster }, null, 2) + "\n",
    );
    console.log(`wrote ${fileURLToPath(e.roster)}`);
  } finally {
    await workers.close();
  }
}

async function main(): Promise<void> {
  const [id, command, ...rest] = process.argv.slice(2);
  const entry = LAB_GAMES[id];
  if (!entry) {
    console.log(
      `usage: pnpm games-lab <${Object.keys(LAB_GAMES).join("|")}> <bots|eval|tune|elo> ...`,
    );
    process.exitCode = 1;
    return;
  }
  const { pos, flags } = parse(rest);
  if (command === "bots") {
    for (const b of [...Object.values(entry.baselines), ...saved(entry)]) {
      console.log(`${nameOf(entry, b).padEnd(24)} ${b.family} ${JSON.stringify(b.params ?? {})}`);
    }
  } else if (command === "eval") await evalCommand(entry, pos, flags);
  else if (command === "tune") await tuneCommand(entry, pos, flags);
  else if (command === "elo") await eloCommand(entry, flags);
  else {
    console.log("commands: bots, eval <bot> [--vs bot], tune <space>, elo");
    process.exitCode = 1;
  }
}

await main();
