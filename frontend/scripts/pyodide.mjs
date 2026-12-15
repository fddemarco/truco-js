#!/usr/bin/env node
/**
 * Puts what offline games need to run the Python game code in the browser into
 * static/pyodide/ (gitignored): Pyodide itself (copied from node_modules/pyodide) and the
 * wheels of pydantic and its dependencies, the exact versions the backend locks in
 * backend/uv.lock (pydantic-core's WebAssembly build is on PyPI), checked against the lock's
 * sha256. Files already there with the right hash are kept, so a second run needs no network.
 *
 *   pnpm pyodide
 *
 * Writes static/pyodide/wheels.json, the wheels to load in order. Never fails the build: if a
 * wheel can't be fetched, offline games aren't offered and games go through the server.
 */
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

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

async function main() {
  mkdirSync(out, { recursive: true });
  const dist = join(root, "node_modules", "pyodide");
  for (const f of CORE) copyFileSync(join(dist, f), join(out, f));
  const wheels = [];
  for (const name of PACKAGES) {
    const w = wheel(name);
    const path = join(out, w.file);
    if (!existsSync(path) || sha256(readFileSync(path)) !== w.sha256) {
      const res = await fetch(w.url);
      if (!res.ok) throw new Error(`${w.url}: HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (sha256(buf) !== w.sha256) throw new Error(`${w.file}: sha256 doesn't match uv.lock`);
      writeFileSync(path, buf);
      console.log(`pyodide: fetched ${w.file}`);
    }
    wheels.push(w.file);
  }
  writeFileSync(join(out, "wheels.json"), JSON.stringify(wheels));
  console.log(`pyodide: ready in static/pyodide (${wheels.length} wheels)`);
}

main().catch((e) => {
  // Without wheels.json the app doesn't offer offline games (src/lib/local/).
  rmSync(join(out, "wheels.json"), { force: true });
  console.warn(`pyodide: offline games unavailable (${e.message})`);
});
