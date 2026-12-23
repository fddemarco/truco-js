#!/usr/bin/env node
/**
 * Puts what offline games need to run the Python game code in the browser into
 * static/pyodide/ (gitignored):
 *
 * - Pyodide itself (copied from node_modules/pyodide) and the wheels of pydantic and its
 *   dependencies, the exact versions the backend locks in backend/uv.lock (pydantic-core's
 *   WebAssembly build is on PyPI), checked against the lock's sha256.
 * - What makes it start fast (docs/adr/2026-12-23-the-engine-starts-from-a-snapshot.md): the
 *   memory of a Python that has already started (snapshot.bin), and the bytecode of the wheels
 *   (site.bin) and of the game code (app.bin), all gzipped. The worker does without any of them
 *   if it has to, and Python checks each file of bytecode against its source.
 *
 * Everything sits in a folder named by a hash of what is in it, so a new version of the app only
 * downloads what changed: one for Pyodide and the wheels, one for the game code's bytecode.
 * Folders already there are kept, so a second run needs no network and takes no time.
 *
 *   pnpm pyodide
 *
 * Writes static/pyodide/engine.json, which says where each part is (src/lib/local/engine.ts).
 * Never fails the build: if a wheel can't be fetched, offline games aren't offered and games go
 * through the server.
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
const lock = readFileSync(join(root, "..", "backend", "uv.lock"), "utf8");

/** Pyodide's runtime: what loadPyodide fetches from its indexURL. */
const CORE = [
  "pyodide.mjs",
  "pyodide.asm.mjs",
  "pyodide.asm.wasm",
  "python_stdlib.zip",
  "pyodide-lock.json",
];
/** The backend's dependencies the game code imports, in load order. */
const PACKAGES = [
  "typing-extensions",
  "annotated-types",
  "typing-inspection",
  "pydantic-core",
  "pydantic",
];
/** The wheel tag Pyodide 314 (CPython 3.14) loads compiled packages with. */
const WASM_TAG = "cp314-cp314-pyemscripten_2026_0_wasm32";

/** A package's wheel in uv.lock: the WebAssembly build, else the pure-Python one. */
function wheel(name) {
  const block = lock.split("\n[[package]]\n").find((b) => b.startsWith(`name = "${name}"\n`));
  if (!block) throw new Error(`${name} is not in backend/uv.lock`);
  const wheels = [...block.matchAll(/\{ url = "([^"]+\.whl)", hash = "sha256:([0-9a-f]+)"/g)];
  const pick =
    wheels.find(([, url]) => url.endsWith(`-${WASM_TAG}.whl`)) ??
    wheels.find(([, url]) => url.endsWith("-py3-none-any.whl"));
  if (!pick) throw new Error(`${name}: no wheel for Pyodide in backend/uv.lock`);
  return { url: pick[1], sha256: pick[2], file: pick[1].split("/").pop() };
}

const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

/** Bump when what this script makes changes, so the folders get new names. */
const RECIPE = "1";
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

/** Files in one: a JSON index ([path, length] each), its length before it, then their bytes. */
function pack(files) {
  const index = Buffer.from(JSON.stringify(files.map(([path, data]) => [path, data.length])));
  const size = Buffer.alloc(4);
  size.writeUInt32LE(index.length);
  return gzipSync(Buffer.concat([size, index, ...files.map(([, data]) => data)]), { level: 9 });
}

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

const quiet = { messageCallback: () => {} };

/** The bytecode of every .py under `dir`, as Python would cache it. CHECKED_HASH: Python only
 * uses it if it was made from the very source it finds. */
function bytecode(py, dir) {
  const files = py.runPython(`
import glob, py_compile
[py_compile.compile(f, doraise=True, invalidation_mode=py_compile.PycInvalidationMode.CHECKED_HASH)
 for f in sorted(glob.glob(${JSON.stringify(dir + "/**/*.py")}, recursive=True))]`);
  const made = files.toJs();
  files.destroy();
  return pack(made.map((f) => [f, Buffer.from(py.FS.readFile(f))]));
}

/** The memory of a Python that has started and imported STDLIB. */
async function snapshot() {
  const py = await loadPyodide({ indexURL: dist, _makeSnapshot: true });
  py.runPython(`
import gc, importlib
for name in ${JSON.stringify(STDLIB)}:
    importlib.import_module(name)
del name, importlib
gc.collect()
del gc`);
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
  const wheels = PACKAGES.map(wheel);
  const version = JSON.parse(readFileSync(dist + "package.json", "utf8")).version;
  const engine = sha256([RECIPE, version, STDLIB, ...wheels.map((w) => w.sha256)].join()).slice(
    0,
    12,
  );
  let snap = existsSync(join(out, engine, "snapshot.bin"));
  let site = existsSync(join(out, engine, "site.bin"));
  await folder(engine, async (dir) => {
    for (const f of CORE) copyFileSync(dist + f, join(dir, f));
    for (const w of wheels) {
      const res = await fetch(w.url);
      if (!res.ok) throw new Error(`${w.url}: HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (sha256(buf) !== w.sha256) throw new Error(`${w.file}: sha256 doesn't match uv.lock`);
      writeFileSync(join(dir, w.file), buf);
    }
    snap = await optional("snapshot", async () =>
      writeFileSync(join(dir, "snapshot.bin"), await snapshot()),
    );
    site = await optional("bytecode of the wheels", async () => {
      const py = await loadPyodide({ indexURL: dist });
      await py.loadPackage(
        wheels.map((w) => join(dir, w.file)),
        quiet,
      );
      const at = py.runPython("import pydantic, os; os.path.dirname(pydantic.__path__[0])");
      writeFileSync(join(dir, "site.bin"), bytecode(py, at));
    });
  });

  const code = sources();
  const hash = createHash("sha256").update(engine);
  for (const [path, data] of code) hash.update(path).update(data);
  const game = hash.digest("hex").slice(0, 12);
  const compiled = await optional("bytecode of the game code", () =>
    folder(game, async (dir) => {
      const py = await loadPyodide({ indexURL: dist });
      for (const [path, data] of code) {
        py.FS.mkdirTree(dirname(path));
        py.FS.writeFile(path, data);
      }
      writeFileSync(join(dir, "app.bin"), bytecode(py, "/game"));
    }),
  );

  for (const f of readdirSync(out))
    if (f !== engine && f !== game) rmSync(join(out, f), { recursive: true });
  const parts = {
    base: `${engine}/`,
    wheels: wheels.map((w) => w.file),
    snapshot: snap ? `${engine}/snapshot.bin` : null,
    bytecode: [...(site ? [`${engine}/site.bin`] : []), ...(compiled ? [`${game}/app.bin`] : [])],
  };
  writeFileSync(join(out, "engine.json"), JSON.stringify(parts));
  console.log(`pyodide: ready in static/pyodide (${wheels.length} wheels)`);
}

main().catch((e) => {
  // Without engine.json the app doesn't offer offline games (src/lib/local/).
  rmSync(join(out, "engine.json"), { force: true });
  console.warn(`pyodide: offline games unavailable (${e.message})`);
});
