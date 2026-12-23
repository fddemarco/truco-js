#!/usr/bin/env node
/**
 * Puts what offline games need to run the Python game code in the browser into
 * static/pyodide/ (gitignored):
 *
 * - Pyodide itself, copied from node_modules/pyodide.
 * - The memory of a Python that has already started and imported every game (snapshot.bin,
 *   gzipped), which is what makes it start fast: docs/adr/2026-12-23-the-games-are-in-the-snapshot.md.
 *   The worker does without it if it has to. A snapshot can't hold compiled libraries, so
 *   backend/browser/pydantic.py stands in for pydantic.
 *
 * Each is in a folder named by a hash of what it is made from, so a new version of the app only
 * downloads what changed. Folders already there are kept, so a second run takes no time.
 *
 *   pnpm pyodide
 *
 * Writes static/pyodide/engine.json, which says where each part is (src/lib/local/engine.ts).
 * Never fails the build: without it, offline games aren't offered and games go through the server.
 */
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { loadPyodide } from "pyodide";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "static", "pyodide");

/** Pyodide's runtime: what loadPyodide fetches from its indexURL. */
const CORE = [
  "pyodide.mjs",
  "pyodide.asm.mjs",
  "pyodide.asm.wasm",
  "python_stdlib.zip",
  "pyodide-lock.json",
];
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

/** Bump when what this script makes changes, so the folders get new names. */
const RECIPE = "2";
/** What the game code imports from the standard library, already imported in the snapshot. */
const STDLIB = [
  "__future__ abc annotationlib ast base64 bisect collections contextvars copy dataclasses",
  "datetime decimal email.message email.utils enum fractions functools hashlib heapq hmac",
  "importlib.metadata inspect ipaddress itertools json math pathlib pickle platform random re",
  "secrets statistics string struct traceback types typing urllib.parse uuid weakref zipfile",
  "zoneinfo",
]
  .join(" ")
  .split(" ");
const dist = join(root, "node_modules", "pyodide") + "/";
const app = join(root, "..", "backend", "app");
const python = join(root, "..", "backend", "browser");

/** Fills `<out>/<name>/`, all or nothing: a folder that is there is complete. */
async function folder(name, fill) {
  const path = join(out, name);
  if (existsSync(path)) return;
  const making = join(out, "making");
  rmSync(making, { recursive: true, force: true });
  mkdirSync(making, { recursive: true });
  await fill(making);
  renameSync(making, path);
  console.log(`pyodide: made ${name}`);
}

/** The memory of a Python that has started and imported every game (backend/browser/boot.py). */
async function snapshot(code) {
  const py = await loadPyodide({ indexURL: dist, _makeSnapshot: true });
  for (const [path, data] of code) {
    py.FS.mkdirTree(dirname(path));
    py.FS.writeFile(path, data);
  }
  py.runPython(`
import importlib
for name in ${JSON.stringify(STDLIB)}:
    importlib.import_module(name)`);
  py.runPython(readFileSync(join(python, "boot.py"), "utf8"));
  py.runPython(`
import gc, pydantic
from app.games.catalogue import GAMES
list(GAMES.values())
pydantic.build()
gc.collect()`);
  return gzipSync(py.makeMemorySnapshot(), { level: 9 });
}

/** The game code: what the worker bundles (src/lib/local/worker.ts), by its path there. */
function sources() {
  return readdirSync(app, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && f.name.endsWith(".py"))
    .map((f) => relative(app, join(f.parentPath, f.name)).replaceAll("\\", "/"))
    .filter((f) => (f.includes("/") || f === "__init__.py") && !f.startsWith("routers/"))
    .sort()
    .map((f) => [`/game/app/${f}`, readFileSync(join(app, f))]);
}

/** Makes one of the parts that only save time: without it the engine starts, slower. */
async function optional(name, make) {
  try {
    await make();
    return true;
  } catch (e) {
    console.warn(`pyodide: no ${name}, offline games start slower (${e.message})`);
    return false;
  }
}

async function main() {
  const version = JSON.parse(readFileSync(dist + "package.json", "utf8")).version;
  const engine = sha256([RECIPE, version].join()).slice(0, 12);
  await folder(engine, async (dir) => {
    for (const f of CORE) copyFileSync(dist + f, join(dir, f));
  });
  const code = [...sources(), ["/game/pydantic.py", readFileSync(join(python, "pydantic.py"))]];
  const hash = createHash("sha256").update(engine).update(STDLIB.join());
  for (const [path, data] of code) hash.update(path).update(data);
  hash.update(readFileSync(join(python, "boot.py")));
  const game = hash.digest("hex").slice(0, 12);
  const snap = await optional("snapshot", () =>
    folder(game, async (dir) => writeFileSync(join(dir, "snapshot.bin"), await snapshot(code))),
  );
  for (const f of readdirSync(out))
    if (f !== engine && f !== game) rmSync(join(out, f), { recursive: true });
  const parts = { base: `${engine}/`, snapshot: snap ? `${game}/snapshot.bin` : null };
  writeFileSync(join(out, "engine.json"), JSON.stringify(parts));
  console.log("pyodide: ready in static/pyodide");
}

main().catch((e) => {
  // Without engine.json the app doesn't offer offline games (src/lib/local/).
  rmSync(join(out, "engine.json"), { force: true });
  console.warn(`pyodide: offline games unavailable (${e.message})`);
});
