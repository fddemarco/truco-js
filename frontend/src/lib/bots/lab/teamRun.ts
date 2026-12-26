/**
 * The team nets' commands: `pnpm lab team deep` trains one (`teamDeep.ts`), `pnpm lab team
 * compare a,b` puts team bots side by side on fresh deals, over the training pool, over teams
 * held out of it, and at a table without señas; `pnpm lab team promote` seats one as the
 * table's champion, and `pnpm lab team roster` rates every bot the table offers.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { fit, tierOf } from "@juegos/lab/elo";
import { evaluate } from "@juegos/lab/eval";
import type { Spec } from "@juegos/lab/game";
import { Pool } from "@juegos/lab/pool";
import { roundRobin } from "@juegos/lab/ratings";
import { DeepNet } from "../bots/deep.ts";
import { teamShape } from "../bots/teamdeep.ts";
import { labName, TEAM_CHAMPION, TEAM_CORES, TEAM_LAYERS, teamKey } from "../teamCatalog.ts";
import { championSpec } from "../teamChampions.ts";
import { SAVED } from "./catalog.ts";
import { DEFAULTS } from "./deep.ts";
import { lineup, lineupOf, mesa, metricOf } from "./mesaGame.ts";
import { resolveTeam } from "./team.ts";
import { TeamDeepTrainer } from "./teamDeep.ts";

/** The teams a net trains against: the table's strongest, and styles that bet unlike them. */
export const TEAM_POOL = [
  "local-sheriff@liar",
  "local-sheriff@live",
  "local-sheriff@alone",
  "local-ahorrativo@liar",
  "local-ahorrativo@socio",
  "local-caller@live",
  "local-mentiroso@live",
  "local-envidioso@socio",
  "local-prolijo@live",
  "local-maniac@live",
  "local-faltero@liar",
  "local-shover@socio",
  "local-callado@live",
  "local-sheriff@live+local-prolijo@live",
];

/** Teams no net trains against. `planner-solo` searches (each seat alone, on what it may
 * know): the strongest fair rival, and unlike the rest. */
export const TEAM_HELD_OUT = [
  "local-sheriff@socio",
  "local-ahorrativo@live",
  "local-caller@liar",
  "local-mentiroso@liar",
  "local-envidioso@live",
  "local-farolero@live",
  "local-tuned@socio",
  "local-callado@liar+local-faltero@live",
  "planner:samples=16,share=0",
];

type Flags = Record<string, string>;
const pct = (x: number) => `${((x + 1) * 50).toFixed(1)}%`;
const gain = (d: { mean: number; ci: number }) =>
  `${d.mean >= 0 ? "+" : ""}${(d.mean * 50).toFixed(1)}% +/- ${(d.ci * 50).toFixed(1)}`;

export async function teamDeep(f: Flags, print: (row: string) => void): Promise<string> {
  const players = Number(f.players ?? 4);
  const num = (key: string, or: number) => (f[key] === undefined ? or : Number(f[key]));
  const slug = f.slug ?? `team-deep-${players}`;
  const gate = f.gate ?? "local-sheriff@liar";
  const pool = (f.pool?.split(";") ?? TEAM_POOL).map(lineup);
  const init = f.init ? resolveTeam(f.init) : null;
  const shape = teamShape(init?.params ?? f);
  const trainer = new TeamDeepTrainer(
    {
      ...DEFAULTS,
      shape,
      pool,
      players,
      layer: f.layer ?? String(init?.params?.layer ?? "live"),
      mixed: num("mixed", 0.25),
      mute: num("mute", 0.25),
      batch: num("batch", 160),
      epochs: num("epochs", DEFAULTS.epochs),
      minibatches: num("minibatches", DEFAULTS.minibatches),
      entropy: num("entropy", DEFAULTS.entropy),
      proximal: num("proximal", DEFAULTS.proximal),
      replayShare: num("replay-share", 0.25),
      selfShare: num("self", 0.25),
      pfsp: num("pfsp", DEFAULTS.pfsp),
      randomStart: num("random-start", DEFAULTS.randomStart),
      seed: num("seed", DEFAULTS.seed),
    },
    init ? DeepNet.parse(shape, String(init.params?.weights)) : undefined,
  );
  await trainer.ready();
  const units = num("check-units", 400);
  const lines = [
    `Gate: ${gate}; checks: ${units} duplicate partido pairs per opponent, seed 7, over the training pool.`,
    "",
    "| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |",
    "| --- | --- | --- | --- | --- | --- |",
  ];
  const workers = new Pool(mesa);
  const save = () =>
    writeFileSync(
      `${SAVED}${slug}.json`,
      JSON.stringify({ family: "team-deep", params: trainer.spec(slug).params }) + "\n",
    );
  const check = async (label: string, won: number, entropy: number) => {
    const r = await evaluate(
      {
        cand: lineupOf(slug, [trainer.spec(slug)]),
        base: lineup(gate),
        pool: pool.filter((b) => b.name !== gate),
        metric: metricOf(players),
        seed: 7,
        target: 30,
        ladder: [units],
        minEffect: 0,
      },
      workers,
    );
    const row = `| ${label} | ${trainer.partidos.toLocaleString("en")} | ${(won * 100).toFixed(1)}% | ${entropy.toFixed(2)} | ${pct(r.overall.cand.mean)} | ${gain(r.overall.diff!)} |`;
    lines.push(row);
    print(row);
  };
  try {
    if (!init) {
      const teacher = f.teacher ?? "local-sheriff@live";
      const partidos = num("teach", 16_000);
      const per = 320;
      let loss = 0;
      for (let k = 0; k < partidos; k += per) {
        const lr = 0.002 * (1 - (0.9 * k) / partidos);
        loss = (await trainer.imitate(lineup(teacher), per, 0.1, lr)).loss;
      }
      lines.unshift(
        `Started by imitating ${teacher} over ${partidos.toLocaleString("en")} partidos (cross-entropy ${loss.toFixed(3)}).`,
        "",
      );
      print(lines[0]);
      await check("0", 0, 0);
      save();
    }
    const minutes = num("minutes", 30);
    const checks = num("checks", 3);
    const lr = num("lr", 0.0005);
    let spent = 0;
    // The chances against each rival are measured again as the bot learns to beat it: priced
    // by those of a weaker self, gambling the partido on one falta looks right.
    const every = num("price-every", 2);
    let priced = 0;
    for (let k = 0; k < checks && minutes > 0; k++) {
      const until = (minutes * (k + 1)) / checks;
      let updates = 0;
      let won = 0;
      let entropy = 0;
      let kl = 0;
      while (spent < until) {
        if (spent >= priced * every)
          await trainer.price(num("price", 8000), num("seed", 1) + 100 + priced++);
        const t0 = performance.now();
        const s = await trainer.update(lr * (1 - 0.9 * Math.min(1, spent / minutes)));
        spent += (performance.now() - t0) / 60_000;
        updates++;
        won += s.won;
        entropy += s.entropy;
        kl += s.kl;
        if (updates % 50 === 0)
          print(
            `${spent.toFixed(1)} min, ${trainer.partidos} partidos: won ${((won / updates) * 100).toFixed(1)}%, kl ${(kl / updates).toFixed(4)}, scale ${s.scale.toFixed(4)}`,
          );
      }
      save();
      await check(until.toFixed(0), won / updates, entropy / updates);
    }
    return lines.join("\n");
  } finally {
    await Promise.all([workers.close(), trainer.close()]);
  }
}

export async function teamCompare(
  names: string[],
  f: Flags,
  print: (row: string) => void,
): Promise<string> {
  const players = Number(f.players ?? 4);
  const units = Number(f.units ?? 1000);
  const seed = Number(f.seed ?? 5000);
  const base = lineup(f.vs ?? "local-sheriff@liar");
  const others = (from: Spec[], cand: Spec) =>
    from.filter((b) => b.name !== cand.name && b.name !== base.name);
  const trained = (f.pool?.split(";") ?? TEAM_POOL).map(lineup);
  const heldOut = (f["held-out"]?.split(";") ?? TEAM_HELD_OUT).map(lineup);
  const lines = [
    `${players === 4 ? "2 v 2" : "3 v 3"}, ${units.toLocaleString("en")} duplicate partido pairs per opponent, seed ${seed}. Pool: ${trained.length} teams; held out: ${heldOut.map((b) => b.name).join(", ")}.`,
    "",
    `| Bot | Pool | vs ${base.name} | Held out | vs ${base.name} | Worst held out | Without señas | vs ${base.name} | Against ${base.name} | p95 ms |`,
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
  ];
  const workers = new Pool(mesa);
  try {
    for (const name of names) {
      const cand = lineup(name);
      const run = (pool: Spec[], senas: boolean, paired: boolean) =>
        evaluate(
          {
            cand,
            base: paired ? base : undefined,
            pool,
            metric: metricOf(players, senas),
            seed,
            target: 30,
            ladder: [units],
            minEffect: 0,
          },
          workers,
        );
      const a = await run(others(trained, cand), true, true);
      const b = await run(others(heldOut, cand), true, true);
      const c = await run(others([...trained, ...heldOut], cand), false, true);
      const h = await run([base], true, false);
      const worst = b.rows[0]; // weakest first
      const row = `| ${name} | ${pct(a.overall.cand.mean)} | ${gain(a.overall.diff!)} | ${pct(b.overall.cand.mean)} | ${gain(b.overall.diff!)} | ${worst.opp} ${pct(worst.cand.mean)} | ${pct(c.overall.cand.mean)} | ${gain(c.overall.diff!)} | ${pct(h.overall.cand.mean)} | ${a.ms.cand.p95.toFixed(3)} |`;
      lines.push(row);
      print(row);
      if (f.rows)
        for (const x of [...a.rows, ...b.rows])
          print(`  ${x.opp}: ${pct(x.cand.mean)} (${gain(x.diff!)})`);
    }
    return lines.join("\n");
  } finally {
    await workers.close();
  }
}

/** Seats a saved net as its format's champion: `teamChampions.json`. Rate it after
 * (`pnpm lab team roster`). */
export function teamPromote(name: string, players: number): string {
  const { family, params } = resolveTeam(name);
  if (family !== "team-deep") throw new Error(`${name} is not a team-deep net`);
  const path = new URL("../teamChampions.json", import.meta.url);
  const all = JSON.parse(readFileSync(path, "utf8"));
  all[metricOf(players)] = { bot: name, spec: { family, params } };
  writeFileSync(path, `${JSON.stringify(all, null, 2)}\n`);
  return `${metricOf(players)} champion: ${name}`;
}

type Rating = { elo: number; error: number; tier: string };

/** Every team bot a table offers (`teamCatalog.ts`), rated by a round robin on every core: by
 * its key, anchored on random cards alone (team-random) = 1000. */
export async function teamRoster(
  players: number,
  units: number,
  seed: number,
): Promise<Record<string, Rating>> {
  const bots = [
    ...TEAM_CHAMPION.levels.map((l) => lineupOf(l.key, [championSpec(l.key, players)!])),
    ...TEAM_CORES.flatMap((c) =>
      TEAM_LAYERS.map((l) => lineupOf(teamKey(c.key, l.key), [resolveTeam(labName(c.key, l.key))])),
    ),
  ];
  const workers = new Pool(mesa);
  try {
    const o = { metric: metricOf(players), units, seed, target: 30 };
    const r = await roundRobin(bots, o, workers);
    const names = r.bots.map((b) => b.name);
    const rated = fit(names, r.wins, r.games, { name: teamKey("random", "alone"), rating: 1000 });
    const of = new Map(rated.map((b) => [b.name, b]));
    return Object.fromEntries(
      bots.map(({ name }) => {
        const { rating, error } = of.get(name!)!;
        return [name, { elo: Math.round(rating), error: Math.round(error), tier: tierOf(rating) }];
      }),
    );
  } finally {
    await workers.close();
  }
}
