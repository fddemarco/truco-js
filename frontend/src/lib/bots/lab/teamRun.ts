/**
 * The team nets' commands: `pnpm lab team deep` trains one (`teamDeep.ts`), `pnpm lab team
 * compare a,b` puts team bots side by side on fresh deals, over the training pool, over teams
 * held out of it, and at a table without signals; `pnpm lab team promote` seats one as the
 * table's champion, and `pnpm lab team roster` rates every bot the table offers.
 */

import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { fit, tierOf } from "@games/lab/elo";
import { evaluate } from "@games/lab/eval";
import type { Spec } from "@games/lab/game";
import { Pool } from "@games/lab/pool";
import { roundRobin } from "@games/lab/ratings";
import { DeepNet } from "../bots/deep.ts";
import { teamShape } from "../bots/teamdeep.ts";
import { Rng } from "../sim/rng.ts";
import {
  labName,
  sharedKey,
  TEAM_CHAMPION,
  TEAM_CORES,
  TEAM_LAYERS,
  TEAM_NET_KEYS,
  TEAM_NETS,
  teamKey,
} from "../teamCatalog.ts";
import { championSpec, netSpec } from "../teamChampions.ts";
import { SAVED } from "./catalog.ts";
import { DEFAULTS, widen } from "./deep.ts";
import { lineup, lineupOf, teamTable, metricOf } from "./teamTableGame.ts";
import { resolveTeam } from "./team.ts";
import { TeamDeepTrainer } from "./teamDeep.ts";

/** The teams a net trains against: styles that bet unlike one another, and the format's current
 * champion (`teamDeep`). All count their card on the table when they answer a truco (`-table`):
 * against rivals that fold a hand they are winning, a net learns to sing trucos it has already
 * lost (note 0123). */
export const TEAM_POOL = [
  "local-sheriff-table@liar",
  "local-sheriff-table@live",
  "local-sheriff-table@alone",
  "local-thrifty-table@liar",
  "local-thrifty-table@partner",
  "local-caller-table@live",
  "local-bluffer-table@live",
  "local-envido-lover-table@partner",
  "local-tidy-table@live",
  "local-maniac-table@live",
  "local-falta-lover-table@liar",
  "local-shover-table@partner",
  "local-quiet-table@live",
  "local-sheriff-table@live+local-tidy-table@live",
];

/** Teams no net trains against. `planner-solo` searches (each seat alone, on what it may
 * know): the strongest fair rival, and unlike the rest. */
export const TEAM_HELD_OUT = [
  "local-sheriff-table@partner",
  "local-thrifty-table@live",
  "local-caller-table@liar",
  "local-bluffer-table@liar",
  "local-envido-lover-table@live",
  "local-bluff-caller-table@live",
  "local-tuned-table@partner",
  "local-quiet-table@liar+local-falta-lover-table@live",
  "planner:samples=16,share=0",
];

/** The same for a net that sees its whole team's cards (`share`): its rivals see theirs too, as
 * a person who plays the whole team does, but for a few that make signals. */
export const SHARED_POOL = [
  ...["sheriff", "thrifty", "caller", "bluffer", "envido-lover", "tidy", "maniac"],
  ...["falta-lover", "shover", "quiet"],
]
  .map((core) => `local-${core}-table@oracle`)
  .concat("local-sheriff-table@live", "local-bluffer-table@live", "local-shover-table@partner");

/** `planner` searches over all of its team's cards. */
export const SHARED_HELD_OUT = [
  "local-tuned-table@oracle",
  "local-bluff-caller-table@oracle",
  "local-quiet-table@oracle+local-bluff-caller-table@oracle",
  "local-tuned-table@oracle+local-sheriff-table@oracle",
  "local-tuned-table@live",
  "planner:samples=16,share=1",
];

/** What a net trains against unless told otherwise: every rule bot of `pool` as it is, and again
 * wanting a falta envido only with 90% to win it (`faltaReader.ts`). With only the first, a net
 * sings the falta at will; with only the second, it plays worse against everybody else (notes
 * 0144 to 0147). `compare` keeps to the first, so that its numbers go on meaning the same. */
export function withReaders(pool: readonly string[]): string[] {
  return [...pool, ...pool.filter((b) => !b.includes("+")).map((b) => `reads-falta/90/${b}`)];
}

type Flags = Record<string, string>;
const pct = (x: number) => `${((x + 1) * 50).toFixed(1)}%`;
const gain = (d: { mean: number; ci: number }) =>
  `${d.mean >= 0 ? "+" : ""}${(d.mean * 50).toFixed(1)}% +/- ${(d.ci * 50).toFixed(1)}`;

/** The champion the table has now, as a rival. */
const champion = (players: number) =>
  lineupOf("champion", [championSpec(TEAM_CHAMPION.levels[0].key, players)!]);

export async function teamDeep(f: Flags, print: (row: string) => void): Promise<string> {
  const players = Number(f.players ?? 4);
  const num = (key: string, or: number) => (f[key] === undefined ? or : Number(f[key]));
  const slug = f.slug ?? `team-deep-${players}`;
  const init = f.init ? resolveTeam(f.init) : null;
  const share = Number(init?.params?.share ?? f.share ?? 0) === 1;
  const pool = (f.pool?.split(";") ?? withReaders(share ? SHARED_POOL : TEAM_POOL)).map(lineup);
  if (!f.pool) pool.push(champion(players));
  const like = share ? "local-sheriff-table@oracle" : "local-sheriff-table@live";
  const gate = f.gate ?? like;
  // `--widen 128`: go on from `--init` with more units.
  const from = init && DeepNet.parse(teamShape(init.params ?? {}), String(init.params?.weights));
  const start = from && f.widen ? widen(from, Number(f.widen), new Rng(num("seed", 1))) : from;
  const shape = start?.shape ?? teamShape(f);
  // `--state <file>`: what is trained so far is kept there, and a run that finds it goes on.
  const saved = f.state && existsSync(f.state) ? JSON.parse(readFileSync(f.state, "utf8")) : null;
  const trainer = new TeamDeepTrainer(
    {
      ...DEFAULTS,
      shape,
      pool,
      players,
      share,
      layer: f.layer ?? String(init?.params?.layer ?? (share ? "alone" : "live")),
      // A team that sees all of its cards is always whole.
      mixed: num("mixed", share ? 0 : 0.1),
      mute: num("mute", 0.15),
      faltaGap: num("falta-gap", 0),
      risk: num("risk", 0),
      batch: num("batch", 400),
      epochs: num("epochs", DEFAULTS.epochs),
      minibatches: num("minibatches", DEFAULTS.minibatches),
      entropy: num("entropy", DEFAULTS.entropy),
      proximal: num("proximal", DEFAULTS.proximal),
      replayShare: num("replay-share", 0.5),
      selfShare: num("self", 0.2),
      // Evenly: drawn by how hard they are, the strong ones take most of the matches, and the net
      // forgets the others (notes 0163 to 0167).
      pfsp: num("pfsp", 0),
      randomStart: num("random-start", DEFAULTS.randomStart),
      // Not the same matches again.
      seed: num("seed", DEFAULTS.seed) + (saved ? saved.trainer.matches : 0),
    },
    start ?? undefined,
  );
  await trainer.ready();
  const units = num("check-units", 400);
  const lines = [
    `Gate: ${gate}; checks: ${units} duplicate match pairs per opponent, seed 7, over the training pool.`,
    "",
    "| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |",
    "| --- | --- | --- | --- | --- | --- |",
  ];
  if (saved) {
    trainer.restore(saved.trainer);
    lines.splice(0, lines.length, ...saved.lines);
  }
  const workers = new Pool(teamTable);
  const save = (name = slug) =>
    writeFileSync(
      `${SAVED}${name}.json`,
      JSON.stringify({ family: "team-deep", params: trainer.spec(slug).params }) + "\n",
    );
  const store = (spent: number, checked: number) => {
    // Whole or not at all: the machine may stop while it writes.
    const kept = { trainer: trainer.state(), lines, spent, checked };
    writeFileSync(`${f.state}.part`, JSON.stringify(kept));
    renameSync(`${f.state}.part`, f.state);
  };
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
    const row = `| ${label} | ${trainer.matches.toLocaleString("en")} | ${(won * 100).toFixed(1)}% | ${entropy.toFixed(2)} | ${pct(r.overall.cand.mean)} | ${gain(r.overall.diff!)} |`;
    lines.push(row);
    print(row);
  };
  try {
    if (init && !saved) await check("0", 0, 0);
    if ((!init || f.teach) && !saved) {
      const teacher = f.teacher ?? like;
      const matches = num("teach", 16_000);
      const per = 320;
      let loss = 0;
      for (let k = 0; k < matches; k += per) {
        const lr = num("teach-lr", 0.002) * (1 - (0.9 * k) / matches);
        loss = (await trainer.imitate(lineup(teacher), per, 0.1, lr)).loss;
      }
      lines.unshift(
        `Started by imitating ${teacher} over ${matches.toLocaleString("en")} matches (cross-entropy ${loss.toFixed(3)}).`,
        "",
      );
      print(lines[0]);
      await check("0", 0, 0);
      save();
    }
    const minutes = num("minutes", 30);
    const checks = num("checks", 3);
    const lr = num("lr", 0.0005);
    let spent: number = saved?.spent ?? 0;
    // `--matches`: train for so many instead of so long.
    const goal = num("matches", 0);
    const done = () => (goal ? trainer.matches / goal : spent / minutes);
    let stored = spent;
    // `--keep 1,2,5`: the net as it was at those minutes stays, as `<slug>-m<minutes>`.
    const keep = (f.keep?.split(",") ?? []).map(Number);
    if (keep[0] === 0) save(`${slug}-m${keep.shift()}`);
    // The chances against each rival are measured again as the bot learns to beat it: priced
    // by those of a weaker self, gambling the match on one falta looks right.
    const every = num("price-every", 2);
    let priced = Math.ceil(spent / every);
    if (saved) await trainer.price(num("price", 8000), num("seed", 1) + 99 + priced);
    for (let k: number = saved?.checked ?? 0; k < checks && minutes > 0; k++) {
      const until = (k + 1) / checks;
      let updates = 0;
      let won = 0;
      let entropy = 0;
      let kl = 0;
      while (done() < until) {
        if (spent >= priced * every)
          await trainer.price(num("price", 8000), num("seed", 1) + 100 + priced++);
        const t0 = performance.now();
        const s = await trainer.update(lr * (1 - 0.9 * Math.min(1, done())));
        spent += (performance.now() - t0) / 60_000;
        while (keep.length && spent >= keep[0]) save(`${slug}-m${keep.shift()}`);
        updates++;
        if (f.state && spent - stored >= 5) {
          stored = spent;
          store(spent, k);
        }
        won += s.won;
        entropy += s.entropy;
        kl += s.kl;
        if (updates % 50 === 0)
          print(
            `${spent.toFixed(1)} min, ${trainer.matches} matches: won ${((won / updates) * 100).toFixed(1)}%, kl ${(kl / updates).toFixed(4)}, scale ${s.scale.toFixed(4)}`,
          );
      }
      save();
      await check(spent.toFixed(0), won / updates, entropy / updates);
      if (f.state) store(spent, k + 1);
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
  const base = lineup(f.vs ?? "local-sheriff-table@live");
  const others = (from: Spec[], cand: Spec) =>
    from.filter((b) => b.name !== cand.name && b.name !== base.name);
  const share = f.share === "1";
  const trained = (f.pool?.split(";") ?? (share ? SHARED_POOL : TEAM_POOL)).map(lineup);
  const heldOut = (f["held-out"]?.split(";") ?? (share ? SHARED_HELD_OUT : TEAM_HELD_OUT)).map(
    lineup,
  );
  const lines = [
    `${players === 4 ? "2 v 2" : "3 v 3"}, ${units.toLocaleString("en")} duplicate match pairs per opponent, seed ${seed}. Pool: ${trained.length} teams; held out: ${heldOut.map((b) => b.name).join(", ")}.`,
    "",
    `| Bot | Pool | vs ${base.name} | Held out | vs ${base.name} | Worst held out | Without signals | vs ${base.name} | Against ${base.name} | p95 ms |`,
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
  ];
  const workers = new Pool(teamTable);
  try {
    for (const name of names) {
      const cand = lineup(name);
      const run = (pool: Spec[], signals: boolean, paired: boolean) =>
        evaluate(
          {
            cand,
            base: paired ? base : undefined,
            pool,
            metric: metricOf(players, signals),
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

/** Seats a saved net as the champion of its format and kind: `teamChampions.json`. Rate it after
 * (`pnpm lab team roster`). */
export function teamPromote(name: string, players: number): string {
  const { family, params } = resolveTeam(name);
  if (family !== "team-deep") throw new Error(`${name} is not a team-deep net`);
  const path = new URL("../teamChampions.json", import.meta.url);
  const all = JSON.parse(readFileSync(path, "utf8"));
  const kind = Number(params?.share ?? 0) === 1 ? "-shared" : "";
  all[metricOf(players) + kind] = { bot: name, spec: { family, params } };
  writeFileSync(path, `${JSON.stringify(all, null, 2)}\n`);
  return `${metricOf(players)}${kind} champion: ${name}`;
}

/** Puts a saved net among the ones the table offers besides the champion, as `key` (`TEAM_NETS`):
 * `teamNets.json`. The champions stay in their own file, and this one keeps its own copy, so a
 * promotion never changes it. */
export function teamOffer(name: string, key: string, players: number): string {
  if (!TEAM_NETS.some((n) => n.key === key)) throw new Error(`${key} isn't in TEAM_NETS yet`);
  const { family, params } = resolveTeam(name);
  if (family !== "team-deep") throw new Error(`${name} is not a team-deep net`);
  const path = new URL("../teamNets.json", import.meta.url);
  const all = JSON.parse(readFileSync(path, "utf8"));
  all[key] = { ...all[key], [metricOf(players)]: { bot: name, spec: { family, params } } };
  writeFileSync(path, `${JSON.stringify(all, null, 2)}\n`);
  return `${key}, ${metricOf(players)}: ${name}`;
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
    ...TEAM_CHAMPION.levels
      .flatMap((l) => [l.key, sharedKey(l.key)])
      .concat(TEAM_NET_KEYS)
      .map((key) => lineupOf(key, [netSpec(key, players)!])),
    ...TEAM_CORES.flatMap((c) =>
      TEAM_LAYERS.map((l) => lineupOf(teamKey(c.key, l.key), [resolveTeam(labName(c.key, l.key))])),
    ),
  ];
  const workers = new Pool(teamTable);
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
