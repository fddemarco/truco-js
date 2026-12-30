/**
 * The bot lab's command line (`pnpm lab <command>`).
 *
 *   eval <cand> [--vs <base>] [--pool a,b,...] [--metric partido|mano] [--seed N]
 *        [--ladder 2000,10000,...] [--min-effect X] [--target 30] [--workers N]
 *        [--hypothesis "..." --slug name]        evaluate, with a note when there's a hypothesis
 *   tune <space> [--pool a,b,...] [--units 1000] [--population 24] [--generations 8] [--validate 3]
 *        [--hypothesis "..."]                    tune a space file, then replay the best on a fresh seed
 *   rl [--iterations 10] [--updates 50] [--batch 4000] [--hidden 32] [--lr 0.003]
 *      [--reward points|partido] [--ema 0.99] [--partidos 1 --random-start 0.5 --credit 0.5 --versus 1 --situations 18 --scramble 0.5 --replay 4 --replay-share 0.5] [--eval-every 5] [--memory 1 --recent 1] [--pfsp 2] [--magnet 0.5] [--nash 1 --nash-from ratings] [--gate odds2-pool-1] [--init <rl bot>] [--slug rl] [--hypothesis "..."]
 *                                                  self-play RL; each iteration is gated by an eval
 *   deep [--minutes 30] [--hidden 128] [--history stats|set|gru] [--cards 1] [--learn policy|value]
 *        [--teacher <rl bot> --teach 40000 | --init <deep bot>] [--lr 0.0005] [--batch 400] [--epochs 3]
 *        [--entropy 0.01] [--proximal 1] [--magnet 0] [--pfsp 1] [--self 0.1] [--checks 3] [--pool a,b,...]
 *        [--gate champion] [--slug deep] [--hypothesis "..."]
 *                                                  the deep family: imitate a teacher, then train
 *                                                  against the pool for a fixed time (deep.ts)
 *   compare <a,b,...> [--vs champion] [--units 1000] [--seed 5000] [--slug name --hypothesis "..."]
 *                                                  bots side by side on fresh deals, over the
 *                                                  pool and over bots held out of training
 *   team deep [--players 4|6] [--share 1] [--minutes 30] [--hidden 32] [--layer live] [--teach 16000 | --init <net>]
 *        [--mixed 0.1] [--mute 0.15] [--self 0.2] [--checks 3] [--keep 1,2,5] [--slug name --hypothesis "..."]
 *                                                  the same for a team net (teamDeep.ts), one per format;
 *                                                  --keep saves it at those minutes too.
 *                                                  --share 1: the kind that sees its team's cards
 *                                                  --falta-gap 0.3: a falta lost costs more the
 *                                                  farther its tanto was from the rivals'
 *                                                  --risk 0.2: a mano that swings the partido
 *                                                  costs, won or lost
 *                                                  --widen 128: --init's net with more units
 *                                                  --teacher <net> --teach 200000: also after --init
 *                                                  --partidos 3000000: so many, instead of --minutes
 *                                                  --state <file>: go on from there after a stop
 *   team compare "<a;b;...>" [--players 4|6] [--share 1] [--vs local-sheriff-table@liar] [--units 1000] [--rows 1]
 *                                                  team bots side by side: pool, held out, no señas
 *   team falta "<a;b;...>" [--players 4|6] [--rivals "socio;..."] [--units 1000]
 *                                                  how often each sings the falta envido, with
 *                                                  what tanto and how it ends (faltaReport.ts)
 *                                                  --pool may name `sampled/<net>`: it draws
 *                                                  its moves instead of playing the likeliest
 *   team offer <net> --as <key> [--players 4|6]    puts it among the table's other nets (TEAM_NETS)
 *   hedge <a,b,...> [--units 500] [--seed 7000] [--slug name --hypothesis "..."]
 *                                                  how little each bot suffers against its worst
 *                                                  rivals; list a bandit with its arms (hedge.ts)
 *   style <a,b,...> [--partidos 200] [--seed 7000] [--slug name --hypothesis "..."]
 *                                                  how differently each bot plays from the table's
 *                                                  bots, and whether that is a style of its own
 *   es --init <rl bot> [--generations 20] [--pairs 16] [--sigma 0.02] [--lr 0.01] [--units 60]
 *      [--gate champion] [--slug es] [--hypothesis "..."]
 *                                                  evolution strategies on an rl net's weights
 *   leaks [<bot>] [--manos 200000] [--seed 1] [--show 15]
 *                                                  the bot's costliest decisions
 *   habits [--units 1000] [--partidos 500] [--seed 9000] [--slug name --hypothesis "..."]
 *                                                  what each habit of the champion is worth,
 *                                                  for the tutorial (tutorial/habits.json)
 *   improve [--cycles 1] [--updates 300] [--seed 1000]
 *                                                  the self-improving loop: find the champion's
 *                                                  leaks, train on them, evaluate, promote
 *   elo [--units 500] [--slow-units 150] [--bots a,b,...] [--out ratings]
 *                                                  rate bots by Elo from a round robin (notebook/ratings.md)
 *   verdict <note> keep|drop|iterate "summary"     close a note
 *   promote <bot>                                  make it the champion (the old one joins the hall of fame)
 *   status                                         the notebook's state and the next step
 *   cfr [--iterations 200000] [--min-visits 20] [--chances champion]
 *                                                  MCCFR on the 1v1 mano, writes cfr.json
 *   roster                                         the table's rated bots (roster.json) from ratings.json
 *   tables [--deals 2000000] [--seed 1]            rebuild the win-chance tables (tables.json)
 *          [--policy random|smart] [--out file]    who plays the cards (random: pure statistics)
 *          [--version 2 --bot a,b,...]             v2 (tables2.json): bots drawn from the list, with cantos
 *   play <a> <b> [--seed N]                        one partido, move by move
 *   human new <slug> [--bot champion] [--target 30]  play a bot yourself, one move per command,
 *   human show|move <slug> [move]                  seeing only your own cards (human.ts)
 *   human review <slug> [--advisor champion]       a finished game: both hands, the champion's
 *                                                  picks in your seat, the mano it would have scored
 *   human stats                                    every game played by hand
 *   bots                                           the baselines and bot families
 *
 * Bots are named as in `catalog.ts`: a baseline (`prolijo`), a JSON file, inline JSON, or
 * `family:key=value,...`.
 */

import { actionName } from "../sim/actions.ts";
import { cardName } from "../sim/cards.ts";
import { logAction, logSeat } from "../sim/duel.ts";
import { Partido } from "../sim/partido.ts";
import { Rng, mix } from "../sim/rng.ts";
import { build, families, Observation, observe, type BotSpec } from "../bots/index.ts";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { BASELINES, SAVED, defaultPool, nameOf, resolve } from "./catalog.ts";
import * as champions from "./champions.ts";
import { tune, type Space } from "@juegos/lab/tune";
import { partidoChances } from "./rl.ts";
import { roster, roundRobin, write as writeRatings } from "./ratings.ts";
import { formatLeaks } from "./leaks.ts";
import { Crew, CrewTrainer } from "./crew.ts";
import { cycle } from "./improve.ts";
import { DEFAULTS as DEEP, DeepTrainer } from "./deep.ts";
import { DeepNet, shapeOf } from "../bots/deep.ts";
import { compare, HELD_OUT } from "./compare.ts";
import * as habits from "./habits.ts";
import { format as formatHedge, hedge } from "./hedge.ts";
import { ownStyle, formatStyles } from "./style.ts";
import { generation } from "./es.ts";
import { faltaTable } from "./faltaReport.ts";
import { nashWeights } from "./nash.ts";
import { Mccfr, writeCfr } from "./cfr.ts";
import { PICKS } from "../roster.ts";
import {
  evaluateTeam,
  formatEval,
  coordinationGap,
  GRIDS,
  lineupSpecs,
  senaSweep,
  TABLE,
  TEAM_BOTS,
  teamElo,
} from "./team.ts";
import { teamCompare, teamDeep, teamOffer, teamPromote, teamRoster } from "./teamRun.ts";
import { Net } from "../bots/rl.ts";
import {
  buildTables,
  buildTables2,
  writeTables,
  writeTables2,
  TABLES_PATH,
  TABLES2_PATH,
} from "./tables.ts";
import { DEFAULT_LADDER, evaluate, format as formatReport, type Report } from "@juegos/lab/eval";
import * as notebook from "./notebook.ts";
import * as human from "./human.ts";
import { truco, type Metric } from "./play.ts";
import { Pool } from "@juegos/lab/pool";

const format = (r: Report) => formatReport(r, truco);

function parse(argv: string[]): { pos: string[]; flags: Record<string, string> } {
  const pos: string[] = [];
  const flags: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) flags[argv[i].slice(2)] = argv[++i] ?? "";
    else pos.push(argv[i]);
  }
  return { pos, flags };
}

async function evalCommand(pos: string[], f: Record<string, string>): Promise<void> {
  const cand = resolve(pos[0]);
  const base = f.vs ? resolve(f.vs) : undefined;
  const names = new Set([nameOf(cand), base && nameOf(base)]);
  const pool = (f.pool ? f.pool.split(",").map(resolve) : defaultPool()).filter(
    (b) => !names.has(nameOf(b)),
  );
  const options = {
    cand,
    base,
    pool,
    metric: (f.metric ?? "partido") as Metric,
    seed: Number(f.seed ?? 1),
    target: Number(f.target ?? 30),
    ladder: f.ladder ? f.ladder.split(",").map(Number) : DEFAULT_LADDER,
    minEffect: Number(f["min-effect"] ?? (f.metric === "mano" ? 0.02 : 0.01)),
  };
  const note = f.hypothesis
    ? notebook.open(
        f.slug ?? nameOf(cand),
        f.hypothesis,
        `pnpm lab ${process.argv.slice(2).map(quote).join(" ")}`,
      )
    : null;
  if (note) console.log(`note ${note.id}: ${note.path}`);
  const workers = new Pool(truco, f.workers ? Number(f.workers) : undefined);
  try {
    const report = await evaluate(options, workers, (r) =>
      console.log(`${r.units} pairs: ${format(r).split("\n")[0]}`),
    );
    const text = format(report);
    console.log(`\n${text}`);
    if (note) notebook.addResults(note, text);
  } finally {
    await workers.close();
  }
}

async function tuneCommand(pos: string[], f: Record<string, string>): Promise<void> {
  const path = existsSync(pos[0]) ? pos[0] : `${SAVED}../spaces/${pos[0]}.json`;
  const space: Space = JSON.parse(readFileSync(path, "utf8"));
  const name = f.slug ?? `${nameOf(space.bot)}-tuned`;
  const pool = (f.pool ? f.pool.split(",").map(resolve) : defaultPool()).filter(
    (b) => nameOf(b) !== nameOf(space.bot),
  );
  const metric = (f.metric ?? "partido") as Metric;
  const seed = Number(f.seed ?? 1);
  const target = Number(f.target ?? 30);
  const note = f.hypothesis
    ? notebook.open(name, f.hypothesis, `pnpm lab ${process.argv.slice(2).map(quote).join(" ")}`)
    : null;
  const workers = new Pool(truco, f.workers ? Number(f.workers) : undefined);
  try {
    const trials = await tune(
      {
        space,
        pool,
        metric,
        seed,
        target,
        units: Number(f.units ?? 1000),
        population: Number(f.population ?? 24),
        generations: Number(f.generations ?? 8),
      },
      workers,
      (g, best) =>
        console.log(
          `generation ${g + 1}: best ${best.score.toFixed(4)} ${JSON.stringify(best.params)}`,
        ),
    );
    // Only the replay on a fresh seed counts: tuning overfits its own seeds.
    const lines = [
      `Tuned on seed ${seed}; replayed on seed ${seed + 1000} against the untuned bot.`,
      "",
    ];
    for (const [i, t] of trials.slice(0, Number(f.validate ?? 3)).entries()) {
      const cand = {
        ...space.bot,
        name: `${name}-${i + 1}`,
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
          ladder: DEFAULT_LADDER,
          minEffect: 0.01,
        },
        workers,
      );
      writeFileSync(
        `${SAVED}${cand.name}.json`,
        JSON.stringify({ family: cand.family, params: cand.params }, null, 2) + "\n",
      );
      lines.push(
        `### ${cand.name} (saved; tuning score ${t.score.toFixed(4)})`,
        "",
        "`" + JSON.stringify(t.params) + "`",
        "",
        format(report),
        "",
      );
    }
    const text = lines.join("\n");
    console.log(`\n${text}`);
    if (note) notebook.addResults(note, text);
  } finally {
    await workers.close();
  }
}

/** Bots too slow to train or measure leaks against. */
const SLOW = ["pimc-cards", "calculista"];

const RL_POOL =
  "odds2-pool-1,odds-tuned-1,smart-tuned-1,caller,sheriff,mentiroso,envidioso,prolijo";

/** Self-play RL (`lab/rl.ts`): train, eval against the gate after every iteration, keep the best. */
async function rlCommand(f: Record<string, string>): Promise<void> {
  const slug = f.slug ?? "rl";
  const gate = resolve(f.gate ?? "odds2-pool-1");
  const pool = (f.pool ?? RL_POOL).split(",").map(resolve);
  const evalPool = (f["eval-pool"] ?? RL_POOL).split(",").map(resolve);
  const init = f.init ? resolve(f.init) : null;
  const hidden = init ? Number(init.params?.hidden ?? 32) : Number(f.hidden ?? 32);
  const crew = new Crew();
  const trainer = await CrewTrainer.start(
    {
      hidden,
      batch: Number(f.batch ?? 4000),
      updates: Number(f.updates ?? 50),
      lr: Number(f.lr ?? 0.003),
      entropy: Number(f.entropy ?? 0.01),
      seed: Number(f.seed ?? 1),
      pool,
      selfShare: Number(f.self ?? 0.3),
      leagueShare: Number(f.league ?? 0.3),
      ema: Number(f.ema ?? 0),
      partidos: f.partidos === "1",
      randomStart: Number(f["random-start"] ?? 0.5),
      credit: f.credit === undefined ? undefined : Number(f.credit),
      situations: f.situations ? Number(f.situations) : undefined,
      scramble: f.scramble ? Number(f.scramble) : undefined,
      replay: f.replay ? Number(f.replay) : undefined,
      replayShare: f["replay-share"] ? Number(f["replay-share"]) : undefined,
      memory: f.memory === "1",
      recent: f.recent === "1",
      pfsp: Number(f.pfsp ?? 0),
      magnet: Number(f.magnet ?? 0),
    },
    crew,
    init ? Net.parse(hidden, String(init.params?.weights)) : undefined,
  );
  const priced = f.reward === "partido" || f.credit !== undefined || !!f.replay;
  const W = priced ? (await crew.chances(gate, [undefined], 400_000, 99))[0] : null;
  // Against each rival, not against itself: `--versus 1`.
  const versus = (bot: BotSpec) =>
    W && f.versus === "1" ? crew.chances(bot, pool, 30_000, 99) : Promise.resolve([]);
  let poolWeights: number[] | null = null;
  if (f.nash === "1") {
    // Opponents by the Nash mixture of the round robin (ratings.json), with a floor so every
    // pool bot still shows up.
    const w = nashWeights(pool.map(nameOf), f["nash-from"] ?? "ratings");
    poolWeights = w.map((x) => x + 0.02);
    console.log(pool.map((b, i) => `${nameOf(b)} ${(w[i] * 100).toFixed(1)}%`).join(", "));
  }
  await trainer.rivals(W, await versus(init ?? gate), poolWeights);
  const note = f.hypothesis
    ? notebook.open(slug, f.hypothesis, `pnpm lab ${process.argv.slice(2).map(quote).join(" ")}`)
    : null;
  const workers = new Pool(truco, f.workers ? Number(f.workers) : undefined);
  const lines = [
    `Gate: ${nameOf(gate)}; eval: 2,000 duplicate partido pairs per opponent, seed 7, over ${evalPool.map(nameOf).join(", ")}.`,
    "",
    "| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot |",
    "| --- | --- | --- | --- | --- | --- | --- |",
  ];
  let best = -Infinity;
  try {
    const iterations = Number(f.iterations ?? 10);
    // The gate's eval costs more than the training it checks: `--eval-every n` skips some.
    const evalEvery = Number(f["eval-every"] ?? 1);
    for (let it = 1; it <= iterations; it++) {
      // The chances against each rival change as the bot learns to beat it.
      if (W && f.versus === "1" && it > 1 && it % 5 === 1)
        await trainer.rivals(W, await versus(trainer.spec(slug)), poolWeights);
      let mean = 0;
      let entropy = 0;
      const updates = Number(f.updates ?? 50);
      for (let u = 0; u < updates; u++) {
        const s = await trainer.update();
        mean += s.mean / updates;
        entropy += s.entropy / updates;
      }
      if (it % evalEvery && it !== iterations) continue;
      const cand = trainer.spec(`${slug}-${it}`);
      const report = await evaluate(
        {
          cand,
          base: gate,
          pool: evalPool,
          metric: "partido",
          seed: 7,
          target: 30,
          ladder: [2000],
          minEffect: 0,
        },
        workers,
      );
      const diff = report.overall.diff!;
      const better = diff.mean > best;
      if (better) {
        best = diff.mean;
        await trainer.snapshot();
        writeFileSync(
          `${SAVED}${slug}.json`,
          JSON.stringify({ family: "rl", params: cand.params }) + "\n",
        );
      }
      // Partido values are wins - 1 per duplicate pair (see eval.ts format).
      const pct = (x: number) => `${x >= 0 ? "+" : ""}${(x * 50).toFixed(1)}%`;
      const rate = ((report.overall.cand.mean + 1) * 50).toFixed(1);
      const row = `| ${it} | ${trainer.t.manos.toLocaleString("en")} | ${mean.toFixed(3)} | ${entropy.toFixed(2)} | ${rate}% | ${pct(diff.mean)} +/- ${(diff.ci * 50).toFixed(1)} | ${better ? `yes (league ${trainer.t.league.length})` : "no"} |`;
      lines.push(row);
      console.log(row);
    }
    const text = lines.join("\n");
    console.log(`\n${text}`);
    if (note) notebook.addResults(note, text);
  } finally {
    await Promise.all([workers.close(), crew.close()]);
  }
}

/** Trains a `deep` bot (`lab/deep.ts`) for a fixed time: shapes are compared on what the same
 * minutes give them. The bot saved is the last one, not the best of the checks. */
async function deepCommand(f: Record<string, string>): Promise<void> {
  const slug = f.slug ?? "deep";
  const gate = resolve(f.gate ?? "champion");
  const pool = (f.pool ? f.pool.split(",").map(resolve) : defaultPool()).filter(
    (b) => !SLOW.includes(nameOf(b)),
  );
  const evalPool = pool.filter((b) => nameOf(b) !== nameOf(gate));
  const init = f.init ? resolve(f.init) : null;
  const shape = shapeOf(init?.params ?? f);
  const num = (key: string, or: number) => (f[key] === undefined ? or : Number(f[key]));
  const trainer = await new DeepTrainer(
    {
      shape,
      cards: num("cards", Number(init?.params?.cards ?? 1)) === 1,
      learn: f.learn === "value" ? "value" : "policy",
      pool,
      batch: num("batch", DEEP.batch),
      epochs: num("epochs", DEEP.epochs),
      minibatches: num("minibatches", DEEP.minibatches),
      entropy: num("entropy", DEEP.entropy),
      proximal: num("proximal", DEEP.proximal),
      magnet: num("magnet", DEEP.magnet),
      replayShare: num("replay-share", DEEP.replayShare),
      selfShare: num("self", DEEP.selfShare),
      pfsp: num("pfsp", DEEP.pfsp),
      randomStart: num("random-start", DEEP.randomStart),
      explore: num("explore", DEEP.explore),
      seed: num("seed", DEEP.seed),
    },
    init ? DeepNet.parse(shape, String(init.params?.weights)) : undefined,
  ).ready();
  const note = f.hypothesis
    ? notebook.open(slug, f.hypothesis, `pnpm lab ${process.argv.slice(2).map(quote).join(" ")}`)
    : null;
  const save = () =>
    writeFileSync(
      `${SAVED}${slug}.json`,
      JSON.stringify({ family: "deep", params: trainer.spec(slug).params }) + "\n",
    );
  const lines = [
    `Gate: ${nameOf(gate)}; checks: 1,000 duplicate partido pairs per opponent, seed 7, over the training pool.`,
    "",
    "| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |",
    "| --- | --- | --- | --- | --- | --- |",
  ];
  const workers = new Pool(truco, f.workers ? Number(f.workers) : undefined);
  const crew = new Crew();
  try {
    const check = async (label: string, won: number, entropy: number) => {
      const report = await evaluate(
        {
          cand: trainer.spec(slug),
          base: gate,
          pool: evalPool,
          metric: "partido",
          seed: 7,
          target: 30,
          ladder: [1000],
          minEffect: 0,
        },
        workers,
      );
      const diff = report.overall.diff!;
      const rate = ((report.overall.cand.mean + 1) * 50).toFixed(1);
      const gain = `${diff.mean >= 0 ? "+" : ""}${(diff.mean * 50).toFixed(1)}% +/- ${(diff.ci * 50).toFixed(1)}`;
      const row = `| ${label} | ${trainer.partidos.toLocaleString("en")} | ${(won * 100).toFixed(1)}% | ${entropy.toFixed(2)} | ${rate}% | ${gain} |`;
      lines.push(row);
      console.log(row);
    };
    if (!init) {
      const teacher = resolve(f.teacher ?? "champion");
      const partidos = num("teach", 40_000);
      const per = 800;
      let loss = 0;
      for (let k = 0; k < partidos; k += per) {
        const lr = 0.002 * (1 - (0.9 * k) / partidos);
        loss = (await trainer.imitate(teacher, per, 0.1, lr)).loss;
      }
      lines.unshift(
        `Started by imitating ${nameOf(teacher)} over ${partidos.toLocaleString("en")} partidos (cross-entropy ${loss.toFixed(3)}).`,
        "",
      );
      console.log(lines[0]);
      await check("0", 0, 0);
      save();
    }
    const minutes = num("minutes", 30);
    const checks = num("checks", 3);
    const lr = num("lr", 0.0005);
    let spent = 0;
    // The chances against each rival are measured again as the bot learns to beat it.
    const price = async (k: number) => {
      const [W, ...versus] = await crew.chances(
        trainer.spec(slug),
        [undefined, ...pool],
        k ? 20_000 : 30_000,
        num("seed", 1) + 100 + k,
      );
      await trainer.rivals(W, versus);
    };
    for (let k = 0; k < checks && minutes > 0; k++) {
      await price(k);
      const until = (minutes * (k + 1)) / checks;
      let updates = 0;
      let won = 0;
      let entropy = 0;
      let kl = 0;
      while (spent < until) {
        const t0 = performance.now();
        const s = await trainer.update(lr * (1 - 0.9 * Math.min(1, spent / minutes)));
        spent += (performance.now() - t0) / 60_000;
        updates++;
        won += s.won;
        entropy += s.entropy;
        kl += s.kl;
        if (updates % 100 === 0)
          console.log(
            `${spent.toFixed(1)} min, ${trainer.partidos} partidos: won ${((won / updates) * 100).toFixed(1)}%, kl ${(kl / updates).toFixed(4)}, scale ${s.scale.toFixed(4)}`,
          );
      }
      save();
      await check(until.toFixed(0), won / updates, entropy / updates);
    }
    const text = lines.join("\n");
    console.log(`\n${text}`);
    if (note) notebook.addResults(note, text);
  } finally {
    await Promise.all([workers.close(), crew.close(), trainer.close()]);
  }
}

/** A note with its hypothesis, when the command has one. */
function openNote(f: Record<string, string>, slug: string): notebook.Note | null {
  if (!f.hypothesis) return null;
  const command = `pnpm lab ${process.argv.slice(2).map(quote).join(" ")}`;
  return notebook.open(f.slug ?? slug, f.hypothesis, command);
}

async function hedgeCommand(pos: string[], f: Record<string, string>): Promise<void> {
  const bots = pos[0].split(",").map(resolve);
  const units = Number(f.units ?? 500);
  const seed = Number(f.seed ?? 7000);
  const named = new Set(bots.map(nameOf));
  const others = (from: BotSpec[]) =>
    from.filter((b) => !named.has(nameOf(b)) && !SLOW.includes(nameOf(b)));
  const note = openNote(f, "hedge");
  const workers = new Pool(truco, f.workers ? Number(f.workers) : undefined);
  try {
    const lines: string[] = [];
    for (const [title, rivals] of [
      ["Pool", others(defaultPool())],
      ["Held out", others(HELD_OUT.map(resolve))],
    ] as const) {
      const { rows } = await hedge(bots, rivals, units, seed, workers);
      lines.push(
        `${title}: ${rivals.length} rivals, ${units.toLocaleString("en")} duplicate partido pairs each, seed ${seed}.`,
        "",
        formatHedge(rows),
        "",
      );
    }
    const text = lines.join("\n").trim();
    console.log(text);
    if (note) notebook.addResults(note, text);
  } finally {
    await workers.close();
  }
}

function styleCommand(pos: string[], f: Record<string, string>): void {
  const note = openNote(f, "style");
  // Levels of the champion play its style with noise: they aren't styles of their own.
  const offered = PICKS.map((p) => p.key).filter((k) => !k.includes("~") && k !== "random");
  const cands = pos[0].split(",");
  const text = formatStyles(
    ownStyle(
      cands.map(resolve),
      offered.filter((k) => !cands.includes(k)).map(resolve),
      Number(f.partidos ?? 200),
      Number(f.seed ?? 7000),
    ),
  );
  console.log(text);
  if (note) notebook.addResults(note, text);
}

/** Bots side by side on the same fresh deals (`lab/compare.ts`). */
async function compareCommand(pos: string[], f: Record<string, string>): Promise<void> {
  const cands = pos[0].split(",").map(resolve);
  const base = resolve(f.vs ?? "champion");
  const pool = defaultPool().filter(
    (b) => !SLOW.includes(nameOf(b)) && ![nameOf(base), "champion"].includes(nameOf(b)),
  );
  const note = f.hypothesis
    ? notebook.open(
        f.slug ?? "compare",
        f.hypothesis,
        `pnpm lab ${process.argv.slice(2).map(quote).join(" ")}`,
      )
    : null;
  const workers = new Pool(truco, f.workers ? Number(f.workers) : undefined);
  try {
    const text = await compare(
      cands,
      base,
      pool,
      HELD_OUT.map(resolve),
      Number(f.units ?? 1000),
      Number(f.seed ?? 5000),
      workers,
      console.log,
    );
    console.log(`\n${text}`);
    if (note) notebook.addResults(note, text);
  } finally {
    await workers.close();
  }
}

/** Where a bot loses the partido by its choices (`lab/leaks.ts`). */
async function leaksCommand(pos: string[], f: Record<string, string>): Promise<void> {
  const bot = resolve(pos[0] ?? "champion");
  const pool = (f.pool ? f.pool.split(",").map(resolve) : defaultPool()).filter(
    (b) => nameOf(b) !== nameOf(bot) && !SLOW.includes(nameOf(b)),
  );
  const crew = new Crew();
  try {
    const chances = await crew.chances(bot, pool, 60_000, 99);
    const r = await crew.leaks(bot, pool, chances, {
      manos: Number(f.manos ?? 200_000),
      seed: Number(f.seed ?? 1),
    });
    console.log(formatLeaks(r, nameOf(bot), Number(f.show ?? 15)));
  } finally {
    await crew.close();
  }
}

/** What each habit of the champion is worth (`lab/habits.ts`), for the tutorial's lessons. */
async function habitsCommand(f: Record<string, string>): Promise<void> {
  const bot = champions.read().pica_pica;
  const note = f.hypothesis
    ? notebook.open(
        f.slug ?? "habits",
        f.hypothesis,
        `pnpm lab ${process.argv.slice(2).map(quote).join(" ")}`,
      )
    : null;
  const workers = new Pool(truco, f.workers ? Number(f.workers) : undefined);
  try {
    const h = await habits.measure(
      bot,
      habits.TABLE_RIVALS.map(resolve),
      [resolve("champion"), ...HELD_OUT.map(resolve)],
      {
        units: Number(f.units ?? 1000),
        partidos: Number(f.partidos ?? 500),
        seed: Number(f.seed ?? 9000),
      },
      workers,
      console.log,
    );
    habits.write(h);
    const text = habits.format(h);
    console.log(`\n${text}`);
    if (note) notebook.addResults(note, text);
  } finally {
    await workers.close();
  }
}

/** The self-improving loop (`lab/improve.ts`): each cycle is a note, and its promotions are
 * written to champions.json. The table offers a new champion once it is rated (`elo`, then
 * PICKS in roster.ts and `roster`). */
async function improveCommand(f: Record<string, string>): Promise<void> {
  const workers = new Pool(truco, f.workers ? Number(f.workers) : undefined);
  const cycles = Number(f.cycles ?? 1);
  const seed = Number(f.seed ?? 1000);
  const crew = new Crew();
  try {
    for (let i = 0; i < cycles; i++) {
      const champion = resolve("champion");
      const real = champions.read().pica_pica;
      if (champion.family !== "rl")
        throw new Error("the loop trains rl bots only; go on with `pnpm lab deep --init champion`");
      const note = notebook.open(
        `${f.slug ?? "improve"}-${i + 1}`,
        `Trained on the decisions that cost ${nameOf(real)} most, each rewarded by what it is worth, a candidate beats it over the pool on fresh deals.`,
        `pnpm lab ${process.argv.slice(2).map(quote).join(" ")}`,
      );
      const name = `rl-improve-${note.id}`;
      const r = await cycle(
        champion,
        {
          pool: defaultPool(),
          slow: SLOW,
          updates: Number(f.updates ?? 300),
          batch: Number(f.batch ?? 400),
          leakManos: Number(f["leak-manos"] ?? 200_000),
          chanceManos: 30_000,
          ladder: f.ladder ? f.ladder.split(",").map(Number) : [2000, 10_000],
          focus: Number(f.focus ?? 200),
          seed: seed + 100 * i,
        },
        name,
        workers,
        crew,
        (line) => console.log(`note ${note.id}: ${line}`),
      );
      writeFileSync(
        `${SAVED}${name}.json`,
        JSON.stringify({ family: "rl", params: r.candidate.params }) + "\n",
      );
      notebook.addResults(note, `${formatLeaks(r.leaks, nameOf(real))}\n\n${format(r.report)}`);
      const verdict = r.promote ? "keep" : "drop";
      notebook.close(
        notebook.find(note.id),
        verdict,
        `${r.why}.${r.promote ? " Promoted." : " Not promoted."}`,
      );
      console.log(`note ${note.id}: ${verdict}, ${r.why}`);
      if (r.promote) champions.promote({ ...r.candidate, name });
    }
  } finally {
    await Promise.all([workers.close(), crew.close()]);
  }
}

/** MCCFR on the 1v1 mano (`lab/cfr.ts`): trains and writes the cfr bot's table (cfr.json). */
function cfrCommand(f: Record<string, string>): void {
  const iterations = Number(f.iterations ?? 200_000);
  const minVisits = Number(f["min-visits"] ?? 20);
  const chances = partidoChances(resolve(f.chances ?? "champion"), 400_000, 99);
  const m = new Mccfr(chances, Number(f.seed ?? 1));
  const t0 = performance.now();
  const step = Math.min(iterations, 20_000);
  while (m.iterations < iterations) {
    m.run(Math.min(step, iterations - m.iterations));
    const s = ((performance.now() - t0) / 1000).toFixed(0);
    console.log(
      `${m.iterations.toLocaleString("en")} iterations, ${m.nodes.size.toLocaleString("en")} info sets, ${s}s`,
    );
  }
  const t = m.table(minVisits);
  writeCfr(t);
  console.log(
    `cfr.json: ${t.meta.infosets.toLocaleString("en")} info sets visited ${minVisits}+ times`,
  );
}

/** Evolution strategies (`lab/es.ts`) from an rl bot, gated by an eval every few generations. */
async function esCommand(f: Record<string, string>): Promise<void> {
  const slug = f.slug ?? "es";
  const init = resolve(f.init ?? "champion");
  const hidden = Number(init.params?.hidden ?? 32);
  let net = Net.parse(hidden, String(init.params?.weights));
  const gate = resolve(f.gate ?? "champion");
  const pool = (f.pool ?? RL_POOL).split(",").map(resolve);
  const o = {
    pairs: Number(f.pairs ?? 16),
    sigma: Number(f.sigma ?? 0.02),
    lr: Number(f.lr ?? 0.01),
    units: Number(f.units ?? 60),
    pool,
    seed: Number(f.seed ?? 1),
  };
  const note = f.hypothesis
    ? notebook.open(slug, f.hypothesis, `pnpm lab ${process.argv.slice(2).map(quote).join(" ")}`)
    : null;
  const workers = new Pool(truco, f.workers ? Number(f.workers) : undefined);
  const lines = [
    `Gate: ${nameOf(gate)}; eval every ${f.every ?? 5} generations: 2,000 duplicate partido pairs per opponent, seed 7.`,
    "",
    "| Generation | Mean fitness (pairs) | vs gate (paired) | Saved |",
    "| --- | --- | --- | --- |",
  ];
  let best = -Infinity;
  try {
    for (let g = 1; g <= Number(f.generations ?? 20); g++) {
      const r = await generation(net, o, g, workers);
      net = r.net;
      let cell = "";
      let saved = "";
      if (g % Number(f.every ?? 5) === 0) {
        const cand = {
          family: "rl",
          name: `${slug}-${g}`,
          params: { hidden, weights: net.toString() },
        };
        const report = await evaluate(
          {
            cand,
            base: gate,
            pool,
            metric: "partido",
            seed: 7,
            target: 30,
            ladder: [2000],
            minEffect: 0,
          },
          workers,
        );
        const d = report.overall.diff!;
        cell = `${d.mean >= 0 ? "+" : ""}${(d.mean * 50).toFixed(1)}% +/- ${(d.ci * 50).toFixed(1)}`;
        if (d.mean > best) {
          best = d.mean;
          writeFileSync(
            `${SAVED}${slug}.json`,
            JSON.stringify({ family: "rl", params: cand.params }) + "\n",
          );
          saved = "yes";
        }
      }
      const row = `| ${g} | ${((r.mean + 1) * 50).toFixed(1)}% | ${cell} | ${saved} |`;
      lines.push(row);
      console.log(row);
    }
    const text = lines.join("\n");
    if (note) notebook.addResults(note, text);
  } finally {
    await workers.close();
  }
}

function status(): void {
  const all = notebook.notes();
  const open = all.find((n) => !n.verdict);
  const recent = all.filter((n) => n.verdict).slice(-3);
  const champ = champions.read().pica_pica;
  console.log(`champion: ${nameOf(champ)} (${JSON.stringify(champ.params ?? {})})`);
  console.log(
    `notes: ${all.length}, last verdicts: ${recent.map((n) => `${n.id} ${n.verdict}`).join(", ") || "none"}`,
  );
  if (open) {
    const has = open.text.includes("## Results");
    console.log(
      `next: ${has ? `read the results of note ${open.id} and give a verdict` : `run note ${open.id} (its command is in the note)`}`,
    );
    console.log(`  ${open.path}`);
  } else if (recent.length === 3 && recent.every((n) => n.verdict === "drop")) {
    console.log(
      "next: three drops in a row. Re-ideate from the weakest matchups, then stop for Franco.",
    );
  } else {
    const ideas = existsSync(IDEAS) ? readFileSync(IDEAS, "utf8") : "";
    const top = ideas.split("\n").find((l) => l.startsWith("- [ ]"));
    console.log(
      top
        ? `next: build and evaluate the top open idea:\n  ${top}`
        : "next: ideate (no open ideas in ideas.md)",
    );
  }
}

const IDEAS = new URL("../notebook/ideas.md", import.meta.url);

function quote(s: string): string {
  return /^[\w.,:=/-]+$/.test(s) ? s : `'${s.replaceAll("'", "'\\''")}'`;
}

function playCommand(pos: string[], f: Record<string, string>): void {
  const bots = [build(resolve(pos[0])), build(resolve(pos[1]))];
  const seed = Number(f.seed ?? 1);
  const p = new Partido(Number(f.target ?? 30), 0);
  const rngs = [new Rng(mix(seed, 0)), new Rng(mix(seed, 1))];
  const obs = new Observation();
  for (let k = 0; !p.finished; k++) {
    const d = p.deal(new Rng(mix(seed, k, 3)));
    const hand = (s: number) => [...d.dealt.slice(s * 3, s * 3 + 3)].map(cardName).join(" ");
    console.log(`mano ${k + 1}, ${p.score[0]}-${p.score[1]}, mano seat ${d.mano}`);
    console.log(`  ${bots[0].name}: ${hand(0)} | ${bots[1].name}: ${hand(1)}`);
    while (!d.finished) {
      const s = d.toAct;
      d.apply(bots[s].act(observe(d, s, obs), rngs[s]));
    }
    const moves = [...d.log.slice(0, d.logLen)].map(
      (e) => `${logSeat(e)}:${actionName(logAction(e), cardName)}`,
    );
    console.log(`  ${moves.join("  ")}  => +${d.points[0]} / +${d.points[1]}`);
    p.close();
  }
  console.log(`${bots[p.winner].name} wins ${p.score[0]}-${p.score[1]}`);
}

/** A person against a bot, one move per command (human.ts). */
function humanCommand(pos: string[], f: Record<string, string>): void {
  const [sub, slug, ...rest] = pos;
  if (sub === "stats") return console.log(human.stats());
  if (!slug) throw new Error("usage: pnpm lab human new|show|move|review|stats <slug> ...");
  if (sub === "new") {
    const g = human.start(slug, f.bot ?? "champion", Number(f.target ?? 30));
    return console.log(human.status(g, human.replay(g)));
  }
  const g = human.load(slug);
  if (sub === "show") return console.log(human.status(g, human.replay(g)));
  if (sub === "move") return console.log(human.move(g, rest.join(" ")));
  if (sub === "review") return console.log(human.review(g, f.advisor ?? "champion"));
  throw new Error(`unknown: human ${sub}`);
}

async function main(): Promise<void> {
  const [command, ...rest] = process.argv.slice(2);
  const { pos, flags } = parse(rest);
  switch (command) {
    case "eval":
      return evalCommand(pos, flags);
    case "verdict": {
      const verdict = pos[1] as notebook.Verdict;
      if (!notebook.VERDICTS.includes(verdict)) throw new Error(`verdict: ${notebook.VERDICTS}`);
      notebook.close(notebook.find(pos[0]), verdict, pos[2] ?? "");
      return;
    }
    case "tune":
      return tuneCommand(pos, flags);
    case "rl":
      return rlCommand(flags);
    case "deep":
      return deepCommand(flags);
    case "compare":
      return compareCommand(pos, flags);
    case "hedge":
      return hedgeCommand(pos, flags);
    case "style":
      return styleCommand(pos, flags);
    case "es":
      return esCommand(flags);
    case "cfr":
      return cfrCommand(flags);
    case "team": {
      // Team bots (2 v 2, 3 v 3): `team eval <cand> --vs <base>`, `team elo` or `team sweep`.
      // A team is a lineup, `a+b(+c)`: one bot per seat.
      const players = Number(flags.players ?? 4);
      const seed = Number(flags.seed ?? 1);
      const units = Number(flags.units ?? 1000);
      if (flags.notice) TABLE.noticeP = Number(flags.notice);
      if (flags.leak) TABLE.leakQ = Number(flags.leak);
      if (flags.error) TABLE.errorE = Number(flags.error);
      if (flags["senas-per-turn"]) TABLE.senasPerTurn = Number(flags["senas-per-turn"]);
      if (flags["off-turn"]) TABLE.offTurn = flags["off-turn"] !== "0";
      // The hypothesis is written before the run.
      const note = flags.hypothesis
        ? notebook.open(
            flags.slug ?? `team-${pos[0]}`,
            flags.hypothesis,
            `pnpm lab ${process.argv.slice(2).map(quote).join(" ")}`,
          )
        : null;
      const t0 = performance.now();
      let text: string;
      if (pos[0] === "eval") {
        const cand = lineupSpecs(pos[1]);
        const base = lineupSpecs(flags.vs ?? "socio-alone");
        const pool = (
          flags.pool ??
          // Homogeneous and mixed-strength teams (notes 0049, 0050); a lineup shorter than
          // the team repeats, so `a+b` in 3 v 3 seats a, b, a.
          "team-random,local-prolijo,local-envidioso,local-mentiroso,local-sheriff,socio-alone," +
            "local-sheriff+local-prolijo,local-mentiroso+local-prolijo,socio-sheriff+local-prolijo"
        )
          .split(",")
          .map(lineupSpecs);
        text = formatEval(
          pos[1],
          flags.vs ?? "socio-alone",
          evaluateTeam(cand, base, pool, players, units, seed),
          players,
          units,
          seed,
        );
      } else if (pos[0] === "elo") {
        const names = flags.bots ? flags.bots.split(",") : Object.keys(TEAM_BOTS);
        text = teamElo(names, players, units, seed);
        // The full roster's ratings go to the notebook; a chosen set only to the note.
        if (!flags.bots)
          writeFileSync(
            new URL(
              `../notebook/ratings-${players === 4 ? "parejas" : "redonda"}.md`,
              import.meta.url,
            ),
            `# Team bot ratings\n\n${text}\n`,
          );
      } else if (pos[0] === "roster") {
        // Every team bot the table offers, rated in 2 v 2 and 3 v 3: teamRoster.json, read
        // by the setup page (`teams.ts`).
        const out: Record<string, unknown> = { units, seed };
        const lines: string[] = [];
        for (const [format, n] of [
          ["parejas", 4],
          ["redonda", 6],
        ] as const) {
          const r = await teamRoster(n, units, seed);
          out[format] = r;
          const top = Object.entries(r).sort((a, b) => b[1].elo - a[1].elo);
          lines.push(
            `${format}: ${top
              .slice(0, 5)
              .map(([k, v]) => `${k} ${v.elo}`)
              .join(", ")} ... ${top.at(-1)![0]} ${top.at(-1)![1].elo}`,
          );
        }
        writeFileSync(
          new URL("../teamRoster.json", import.meta.url),
          `${JSON.stringify(out, null, 2)}\n`,
        );
        text = lines.join("\n");
      } else if (pos[0] === "gap") {
        // How far each seña layer gets toward the clique oracle (`--layers a,b --core c`).
        const pool = (
          flags.pool ??
          "local-sheriff@socio,local-sheriff@alone,local-mentiroso,local-sheriff+local-prolijo,socio-sheriff+local-prolijo"
        )
          .split(",")
          .map(lineupSpecs);
        const layers = (flags.layers ?? "socio,lean,clique").split(",");
        text = coordinationGap(
          flags.core ?? "local-sheriff",
          layers,
          pool,
          players,
          units,
          seed,
          flags.bound ?? "oracle",
        );
      } else if (pos[0] === "sweep") {
        // Seña noise: `--compare cand/base/opp;...` over the error x leak grid.
        const comparisons = (
          flags.compare ??
          "local-sheriff@socio/local-sheriff@mute/local-sheriff@socio;local-sheriff@lean/local-sheriff@socio/local-sheriff@socio;local-sheriff@liar/local-sheriff@socio/local-sheriff@socio"
        )
          .split(";")
          .map((x) => {
            const [cand, base, opp] = x.split("/");
            return { cand, base, opp };
          });
        text = senaSweep(comparisons, GRIDS[flags.grid ?? "log"], players, units, seed);
      } else if (pos[0] === "deep") text = await teamDeep(flags, console.log);
      else if (pos[0] === "compare")
        text = await teamCompare(pos[1].split(";"), flags, console.log);
      else if (pos[0] === "falta")
        text = faltaTable(
          pos[1].split(";"),
          (
            flags.rivals ?? "socio;local-sheriff-table@live;reads-falta/90/local-sheriff-table@live"
          ).split(";"),
          players,
          units,
          seed,
        );
      else if (pos[0] === "promote") text = teamPromote(pos[1], players);
      else if (pos[0] === "offer") text = teamOffer(pos[1], flags.as, players);
      else
        throw new Error(
          "team eval <cand> [--vs base] | elo | roster | sweep | gap | deep | compare | falta | promote | offer",
        );
      text += `\n\n${((performance.now() - t0) / 1000).toFixed(0)} s.`;
      console.log(text);
      if (note) notebook.addResults(note, text);
      return;
    }
    case "roster": {
      // The bots the table offers (roster.ts PICKS), with their Elo from notebook/ratings.json.
      const ratings = JSON.parse(
        readFileSync(new URL("../notebook/ratings.json", import.meta.url), "utf8"),
      );
      const out: Record<string, { elo: number; tier: string; spec: unknown }> = {};
      for (const { key } of PICKS) {
        const b = ratings.bots.find((x: { name: string }) => x.name === key);
        if (!b) {
          console.log(`not rated: ${key}`);
          continue;
        }
        const { name: _, ...spec } = b.spec;
        // A level of an offered bot names it: its weights are written once.
        const of = key.split("~")[0];
        if (of !== key && out[of]) {
          const { base: _base, ...mistakes } = spec.params;
          spec.params = { of, ...mistakes };
        }
        out[key] = { elo: Math.round(b.rating), tier: b.tier, spec };
      }
      writeFileSync(
        new URL("../roster.json", import.meta.url),
        JSON.stringify(out, null, 2) + "\n",
      );
      console.log(`roster.json: ${Object.keys(out).length} bots`);
      return;
    }
    case "elo": {
      const bots = flags.bots ? flags.bots.split(",").map(resolve) : roster();
      const workers = new Pool(truco, flags.workers ? Number(flags.workers) : undefined);
      try {
        const units = Number(flags.units ?? 500);
        const r = await roundRobin(
          bots,
          units,
          Number(flags.seed ?? 1),
          workers,
          Number(flags["slow-units"] ?? Math.min(units, 150)),
        );
        console.log(writeRatings(r, flags.out ?? "ratings"));
      } finally {
        await workers.close();
      }
      return;
    }
    case "promote": {
      const spec = resolve(pos[0]);
      champions.promote(spec);
      console.log(`champion: ${nameOf(spec)}`);
      return;
    }
    case "leaks":
      return leaksCommand(pos, flags);
    case "habits":
      return habitsCommand(flags);
    case "improve":
      return improveCommand(flags);
    case "status":
      return status();
    case "tables": {
      const t0 = performance.now();
      const v2 = flags.version === "2";
      const deals = Number(flags.deals ?? 2_000_000);
      const seed = Number(flags.seed ?? 1);
      const min = Number(flags.min ?? 200);
      const t = v2
        ? buildTables2(deals, seed, min, (flags.bot ?? "odds-tuned-1").split(",").map(resolve))
        : buildTables(deals, seed, min, flags.policy ?? "random");
      if (v2) writeTables2(t);
      else writeTables(t, flags.out);
      const n = (o: object) => Object.keys(o).length;
      console.log(
        `${n(t.envido)} envido and ${n(t.truco)} truco keys -> ${v2 ? TABLES2_PATH : (flags.out ?? TABLES_PATH)} (${((performance.now() - t0) / 1000).toFixed(0)} s)`,
      );
      return;
    }
    case "play":
      return playCommand(pos, flags);
    case "human":
      return humanCommand(pos, flags);
    case "bots":
      console.log(`baselines: ${BASELINES.map(nameOf).join(", ")}`);
      console.log(`families: ${families().join(", ")}`);
      return;
    default:
      console.log(
        "usage: pnpm lab eval|tune|hedge|style|rl|es|cfr|elo|roster|verdict|promote|status|tables|play|bots ... (see src/lib/bots/lab/cli.ts)",
      );
  }
}

await main();
