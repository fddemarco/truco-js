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
 * The app for phones packs the same parts again, smaller (`packEngine`, for scripts/shrink-app.mjs).
 *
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
import { fileURLToPath, pathToFileURL } from "node:url";
import { constants, gzipSync, zstdCompressSync } from "node:zlib";
import { unzipSync, zipSync } from "fflate";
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

/** The modules the game code may import, imported. */
const importStdlib = (py) =>
  py.runPython(`
import importlib
for name in ${JSON.stringify(STDLIB)}:
    importlib.import_module(name)`);

/**
 * A Python that has started and imported these games (backend/browser/boot.py), or every one.
 * An `env` that is there but undefined breaks Pyodide: it is left out instead.
 */
async function started(code, games, env) {
  const py = await loadPyodide({ indexURL: dist, _makeSnapshot: true, ...(env && { env }) });
  for (const [path, data] of code) {
    py.FS.mkdirTree(dirname(path));
    py.FS.writeFile(path, data);
  }
  if (!games) importStdlib(py);
  py.runPython(readFileSync(join(python, "boot.py"), "utf8"));
  py.runPython(`
import gc, pydantic
from app.games.catalogue import GAMES
for game in ${games ? JSON.stringify(games) : "GAMES"}:
    GAMES[game]
pydantic.build()
gc.collect()`);
  return py;
}

/** Its memory. */
const snapshot = async (code) => gzipSync((await started(code)).makeMemorySnapshot(), { level: 9 });

/** Python's library with only what the games may import, and not compressed: the pack does it. */
async function smallLibrary() {
  const py = await loadPyodide({ indexURL: dist });
  importStdlib(py);
  const used = new Set(
    JSON.parse(
      py.runPython(`
import json, sys
json.dumps([m.__file__.split(".zip/")[1] for m in list(sys.modules.values())
    if ".zip/" in (getattr(m, "__file__", None) or "")])`),
    ),
  );
  const all = unzipSync(readFileSync(dist + "python_stdlib.zip"));
  const kept = Object.entries(all).filter(([path]) => used.has(path));
  return Buffer.from(zipSync(Object.fromEntries(kept), { level: 0, mtime: "1980-01-01" }));
}

/**
 * The engine for the app, into `<to>/`: in one zstd file, because Python's memory repeats much of
 * its program, and without what only games that the app doesn't have (`games`; null: it has all)
 * or the docstrings need. Writes its engine.json too (src/lib/local/engine.ts).
 */
export async function packEngine(to, games) {
  const code = [...sources(), ["/game/pydantic.py", readFileSync(join(python, "pydantic.py"))]];
  const own = (path) => {
    const [, id] = /^\/game\/app\/games\/([^/]+)\/entry\.py$/.exec(path) ?? [];
    return !id || games.includes(id);
  };
  const shipped = games ? code.filter(([path]) => own(path)) : code;
  const env = { HOME: "/home/pyodide", PYTHONOPTIMIZE: "2" };
  const files = {
    "pyodide.asm.wasm": readFileSync(dist + "pyodide.asm.wasm"),
    "snapshot.bin": (await started(shipped, games, env)).makeMemorySnapshot(),
    "python_stdlib.zip": await smallLibrary(),
    "pyodide-lock.json": readFileSync(dist + "pyodide-lock.json"),
  };
  const parts = {};
  let at = 0;
  for (const [name, { length }] of Object.entries(files)) parts[name] = [at, (at += length)];
  const pack = zstdCompressSync(Buffer.concat(Object.values(files)), {
    params: {
      [constants.ZSTD_c_compressionLevel]: 22,
      // As far back as the pack is long: that is where the repeated parts are.
      [constants.ZSTD_c_windowLog]: Math.ceil(Math.log2(at)),
    },
  });
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  for (const f of ["pyodide.mjs", "pyodide.asm.mjs"]) copyFileSync(dist + f, join(to, f));
  writeFileSync(join(to, "engine.zst"), pack);
  const engine = { base: "", snapshot: null, pack: { file: "engine.zst", parts } };
  writeFileSync(join(to, "engine.json"), JSON.stringify(engine));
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

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  main().catch((e) => {
    // Without engine.json the app doesn't offer offline games (src/lib/local/).
    rmSync(join(out, "engine.json"), { force: true });
    console.warn(`pyodide: offline games unavailable (${e.message})`);
  });
