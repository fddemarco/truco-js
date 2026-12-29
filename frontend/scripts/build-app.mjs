#!/usr/bin/env node
/**
 * Builds the app for phones into build-app/ (`--developer`: the developers' build of it): the web
 * app with VITE_EDITION=app (src/lib/flags.ts), then without the files only the website uses.
 * `pnpm app:sync` puts it in the Android project. What goes is worked out, never listed: the
 * folders in static/ named after a game the app can't open (it isn't "ready" in published.json), and
 * what the website needs to be installed or work offline.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "build-app");
// The user build is what goes to Google Play; `--developer` keeps everything, with its switches at
// /dev (src/lib/flags.ts).
const developer = process.argv.includes("--developer");
const env = { ...process.env, VITE_EDITION: "app", VITE_BUILD: developer ? "developer" : "user" };

function run(...command) {
  const { status } = spawnSync(command[0], command.slice(1), { cwd: root, env, stdio: "inherit" });
  if (status) process.exit(status);
}

rmSync(out, { recursive: true, force: true });
run("pnpm", "exec", "svelte-kit", "sync");
run("node", "scripts/licenses.mjs");
run("node", "scripts/pyodide.mjs");
run("pnpm", "exec", "vite", "build");

// The app has no server to fall back to: without the engine there are no games.
if (!existsSync(join(out, "pyodide", "engine.json"))) {
  console.error("build-app: the offline engine is missing (scripts/pyodide.mjs)");
  process.exit(1);
}

const lib = join(root, "src", "lib");
const published = JSON.parse(readFileSync(join(lib, "published.json"), "utf8"));
const shut = readdirSync(lib).filter((id) => {
  if (developer) return false;
  return existsSync(join(lib, id, "entry.ts")) && published.games[id] !== "ready";
});
for (const id of shut)
  for (const dir of [id, join("audio", id)])
    rmSync(join(out, dir), { recursive: true, force: true });
for (const file of ["models", "service-worker.js", "manifest.webmanifest", "icons"])
  rmSync(join(out, file), { recursive: true, force: true });
// Voice and camera aren't in the app yet: their libraries are the heaviest files there are.
const built = join(out, "_app");
for (const file of readdirSync(built, { recursive: true }))
  if (!developer && /(^|\/)(vision_wasm_|vosk\.)[^/]*$/.test(file)) rmSync(join(built, file));

// What the players' app doesn't have (left-out.ts): Google's sign-in is easy to find, if it slipped in.
const { accounts } = published.features;
if (!developer && (!accounts.app || accounts.deprecated))
  for (const file of readdirSync(built, { recursive: true }))
    if (/\.js$/.test(file) && readFileSync(join(built, file), "utf8").includes("GoogleSignIn")) {
      console.error(`build-app: ${file} has the accounts, which are off (scripts/left-out.ts)`);
      process.exit(1);
    }

// What a phone whose WebView is too old sees (capacitor.config.ts), in plain HTML it can draw.
writeFileSync(
  join(out, "old-webview.html"),
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<body style="margin:0;padding:3rem 1.5rem;background:#1a0d08;color:#f8e6bd;font:18px/1.5 sans-serif">
<h1>Ignitro</h1>
<p>Para jugar, actualizá <b>Android System WebView</b> y <b>Chrome</b> en Google Play.</p>
<p>To play, update <b>Android System WebView</b> and <b>Chrome</b> on Google Play.</p>
<p><a href="/" style="color:#ffc52e">Volver a probar · Try again</a></p>`,
);
console.log(
  `build-app: ready (${env.VITE_BUILD}), without the files of ${shut.join(", ") || "none"}`,
);
