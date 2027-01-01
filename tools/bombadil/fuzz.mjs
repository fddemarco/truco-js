/**
 * Lets Bombadil loose on the truco of `frontend/build`, at several tables at once, and says each
 * different thing it found one time. `make fuzz` builds the app and runs it.
 *
 *     node fuzz.mjs [--tables 15] [--from 0] [--at-once 3] [--seconds 40] [--url http://...]
 *
 * 15 tables are each size in each version of truco, and 120, those with every other setting.
 * `--from 15` goes on where the last ones ended.
 *
 * The traces go to data/bombadil/<date>/, and `bombadil browser inspect <trace>` opens one: every
 * state, with its screenshot. CHROME is the browser to use, when it isn't installed.
 */
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "../..");
const BOMBADIL = join(HERE, "node_modules/.bin/bombadil");
const PORT = 5199;
// Bombadil ends by itself at its time limit; past this it is stuck.
const GRACE_S = 60;

const { values } = parseArgs({
  options: {
    tables: { type: "string", default: "15" },
    from: { type: "string", default: "0" },
    "at-once": { type: "string", default: "3" },
    seconds: { type: "string", default: "40" },
    url: { type: "string" },
  },
});
const site = values.url ?? `http://localhost:${PORT}`;

const answers = () =>
  fetch(site).then(
    (r) => r.ok,
    () => false,
  );

/** Serves the build, unless `--url` says where the app is. Returns how to stop it. */
async function serve() {
  if (values.url) return () => {};
  if (await answers()) throw Error(`something else is at ${site}: stop it first`);
  const vite = join(ROOT, "frontend/node_modules/vite/bin/vite.js");
  const server = spawn(process.execPath, [vite, "preview", "--port", `${PORT}`, "--strictPort"], {
    cwd: join(ROOT, "frontend"),
    stdio: "ignore",
  });
  process.once("exit", () => server.kill());
  for (let tries = 0; !(await answers()); tries++) {
    if (server.exitCode !== null || tries > 60)
      throw Error("no app: run `pnpm build` in frontend/");
    await sleep(500);
  }
  return () => server.kill();
}

/** One table, until its time is over. Bombadil exits with 2 when it found something. */
function play(trace, number) {
  const sandbox = process.getuid?.() === 0 ? ["--no-sandbox"] : []; // Chromium's refuses root
  const args = ["browser", "test", "--headless", ...sandbox];
  // The coverage of a build in one piece says little, and takes most of the time.
  args.push("--instrument-javascript", "", "--time-limit", `${values.seconds}s`);
  args.push(
    "--output-path",
    trace,
    `${site}/truco/local?table=${number}`,
    join(HERE, "truco.spec.ts"),
  );
  const run = spawn(BOMBADIL, args, {
    stdio: ["ignore", "ignore", "pipe"],
    timeout: (Number(values.seconds) + GRACE_S) * 1000,
  });
  let said = "";
  run.stderr.on("data", (d) => (said = (said + d).slice(-2000)));
  return new Promise((done) => run.once("exit", (code) => done({ code, said })));
}

/** What made a property false, without what changes from one game to the next. */
function detail(name, cells) {
  const { table, engine } = cells;
  const why = {
    noErrorBanner: () => table?.alert,
    controlsStayInTheWindow: () => `at ${table?.size}`,
    controlsDontOverlap: () => `at ${table?.size}`,
    playsByTheReglamento: () => engine?.wrong.at(-1)?.replace(/^mano \d+: /, ""),
    noBotBreaks: () => engine?.broken.at(-1),
    nothingIsRefused: () => engine?.refused.at(-1),
  }[name]?.();
  // A refused move names itself, its card and its seat: it is one thing, and the log says which.
  return (why ?? "")
    .replace(/"(game_id|seat|source|kind)":("[^"]*"|\d+),?/g, "")
    .replace(/Action\(kind=<.*?\) is not legal for seat \d/, "the move is not legal");
}

/** The states of a trace, one by one: a minute of them doesn't fit in a string. */
async function* states(trace) {
  const run = spawn(BOMBADIL, ["trace", "--json", trace], { stdio: ["ignore", "pipe", "ignore"] });
  for await (const line of createInterface({ input: run.stdout })) {
    const { index, metadata } = JSON.parse(line);
    if (metadata) yield { index, ...metadata };
  }
}

const found = new Map();
const played = new Map(); // manos, by size and version
const totals = { states: 0, manos: 0, partidos: 0 };
async function read(trace) {
  const cells = {};
  const [manos, partidos] = [new Set(), new Set()];
  let before = null;
  for await (const { index, action, snapshots = [], violations = [] } of states(trace)) {
    totals.states++;
    // Only the cells that changed are written again.
    for (const { name, value } of snapshots) cells[name] = value;
    for (const line of cells.engine?.recent ?? []) {
      if (line.startsWith("game.mano_finished")) manos.add(line);
      if (line.startsWith("game.finished")) partidos.add(line);
    }
    for (const { name } of violations) {
      const why = detail(name, cells);
      const key = `${name} ${why}`;
      const seen = found.get(key);
      if (seen) seen.traces.add(trace);
      else found.set(key, { name, why, index, action, traces: new Set([trace]), log: cells.engine?.recent ?? [], before }); // prettier-ignore
    }
    before = action;
  }
  const { players = 0, version } = cells.setup ?? {};
  const kind = `${players / 2}v${players / 2} ${version}`;
  played.set(kind, (played.get(kind) ?? 0) + manos.size);
  totals.manos += manos.size;
  totals.partidos += partidos.size;
}

const short = (action) => {
  if (!action || typeof action === "string") return String(action);
  const [kind, x] = Object.entries(action)[0];
  const f = x?.fingerprint;
  return `${kind} ${f?.accessible_name ?? f?.text_content ?? f?.test_id ?? JSON.stringify(x)}`;
};

const dir = join(ROOT, "data/bombadil", new Date().toISOString().slice(0, 19).replaceAll(":", "-"));
mkdirSync(dir, { recursive: true });
const numbers = Array.from({ length: Number(values.tables) }, (_, i) => Number(values.from) + i);
const traces = numbers.map((n) => join(dir, `${n}.bin`));
/** `work` over them all, a few at once. */
async function each(work) {
  const left = [...numbers.keys()];
  const worker = async () => {
    while (left.length) await work(left.shift());
  };
  await Promise.all(Array.from({ length: Number(values["at-once"]) }, worker));
}
const stop = await serve();
let broken = false;
try {
  await each(async (i) => {
    const { code, said } = await play(traces[i], numbers[i]);
    if (code === 0 || code === 2) return;
    broken = true;
    console.error(`Bombadil broke at table ${numbers[i]} (${code}):\n${said}`);
  });
} finally {
  stop();
}
await each((i) => read(traces[i]));

const { states: n, manos, partidos } = totals;
console.log(
  `${traces.length} tables, ${n} states, ${manos} manos and ${partidos} partidos finished.`,
);
console.log([...played].map(([kind, n]) => `${kind}: ${n}`).join(", "));
for (const { name, why, index, action, before, traces: at, log } of found.values()) {
  console.log(`\n${name}${why ? `: ${why}` : ""}`);
  console.log(`  first in ${[...at][0]}, state ${index} (${at.size} of ${traces.length} tables)`);
  console.log(`  after ${short(before)}, then ${short(action)}`);
  for (const line of log.slice(-6)) console.log(`    ${line.slice(0, 200)}`);
}
if (!found.size && !broken) console.log("Nothing found.");
process.exitCode = broken ? 1 : found.size ? 2 : 0;
