#!/usr/bin/env node
/**
 * Builds the app for phones into build-app/ (`--developer`: the developers' build of it): the web
 * app with VITE_EDITION=app (src/lib/flags.ts), then without the files only the website uses, and
 * with the rest made smaller (shrink-app.mjs). It says how much a phone downloads, part by part, and
 * the players' build fails above LIMIT: what made it grow is found then, not in Google Play.
 * `pnpm app:sync` puts it in the Android project. What goes is worked out, never listed: the
 * folders in static/ named after a game the app can't open (it isn't "ready" in published.json), and
 * what the website needs to be installed or work offline.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";
import { needsPython } from "./left-out.ts";
import { shrink } from "./shrink-app.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "build-app");
// The user build is what goes to Google Play; `--developer` keeps everything, with its switches at
// /dev (src/lib/flags.ts).
const developer = process.argv.includes("--developer");
/** Megabytes of web files in the app, as its package compresses them. */
const LIMIT = 23;
const env = { ...process.env, VITE_EDITION: "app", VITE_BUILD: developer ? "developer" : "user" };

function run(...command) {
  const { status } = spawnSync(command[0], command.slice(1), { cwd: root, env, stdio: "inherit" });
  if (status) process.exit(status);
}

rmSync(out, { recursive: true, force: true });
run("pnpm", "exec", "svelte-kit", "sync");
run("node", "scripts/licenses.mjs");
run("pnpm", "exec", "vite", "build");

const lib = join(root, "src", "lib");
const published = JSON.parse(readFileSync(join(lib, "published.json"), "utf8"));
const ids = readdirSync(lib).filter((id) => existsSync(join(lib, id, "entry.ts")));
const shut = developer ? [] : ids.filter((id) => published.games[id] !== "ready");
for (const id of shut)
  for (const dir of [id, join("audio", id)])
    rmSync(join(out, dir), { recursive: true, force: true });
/** Whether an open game's code says this. */
const isUsed = (text) =>
  ids
    .filter((id) => !shut.includes(id))
    .some((id) =>
      readdirSync(join(lib, id), { recursive: true, encoding: "utf8" }).some(
        (file) =>
          /\.(ts|svelte)$/.test(file) && readFileSync(join(lib, id, file), "utf8").includes(text),
      ),
    );
if (!developer) {
  // The hub only shows the boxes of the games it opens or announces.
  for (const file of readdirSync(join(out, "hub"))) {
    const id = ids.find((id) => file.startsWith(`${id}.`) || file.startsWith(`${id}-`));
    if (id && !published.games[id]) rmSync(join(out, "hub", file));
  }
  if (!isUsed("nglishCard")) rmSync(join(out, "cards", "english"), { recursive: true });
  // The MVP's scenes, but for the voices that the story borrows.
  const { victories } = published.features;
  if (!victories.app || victories.deprecated) {
    const story = join(lib, "story");
    const told = readdirSync(story, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".ts"))
      .map((file) => readFileSync(join(story, file), "utf8"))
      .join();
    rmSync(join(out, "victory"), { recursive: true });
    for (const file of readdirSync(join(out, "audio", "victory")))
      if (!told.includes(`/audio/victory/${file}`)) rmSync(join(out, "audio", "victory", file));
  }
}
const python = needsPython(lib, new Set(shut));
if (!python) rmSync(join(out, "pyodide"), { recursive: true, force: true });
for (const file of ["models", "service-worker.js", "manifest.webmanifest", "icons"])
  rmSync(join(out, file), { recursive: true, force: true });
// The formulas' fonts, for browsers older than any that opens the app: they all read woff2.
for (const file of readdirSync(join(out, "_app"), { recursive: true }))
  if (/KaTeX_[^/]*\.(ttf|woff)$/.test(file)) rmSync(join(out, "_app", file));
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
<p>Para play, actualizá <b>Android System WebView</b> y <b>Chrome</b> en Google Play.</p>
<p>To play, update <b>Android System WebView</b> and <b>Chrome</b> on Google Play.</p>
<p><a href="/" style="color:#ffc52e">Volver a try · Try again</a></p>`,
);
await shrink(out, { python, games: developer ? null : ids.filter((id) => !shut.includes(id)) });

// As the package compresses them. WebP and PNG go as they are: Android's StickersProvider reads them.
const sizes = {};
for (const path of readdirSync(out, { recursive: true, encoding: "utf8" })) {
  const file = join(out, path);
  if (!statSync(file).isFile()) continue;
  const data = readFileSync(file);
  const size = /\.(webp|png)$/.test(path)
    ? data.length
    : Math.min(data.length, deflateRawSync(data).length);
  const top = path.includes("/") ? path.split("/")[0] : "the rest";
  sizes[top] = (sizes[top] ?? 0) + size / 1e6;
}
const total = Object.values(sizes).reduce((sum, size) => sum + size, 0);
for (const [top, size] of Object.entries(sizes).sort((a, b) => b[1] - a[1]))
  console.log(`  ${size.toFixed(2).padStart(6)} MB  ${top}`);
console.log(
  `build-app: ready (${env.VITE_BUILD}), ${total.toFixed(1)} MB, without the files of ${shut.join(", ") || "none"}`,
);
if (!developer && total > LIMIT) {
  console.error(
    `build-app: more than the ${LIMIT} MB that the app may have (LIMIT, in this script)`,
  );
  process.exit(1);
}
