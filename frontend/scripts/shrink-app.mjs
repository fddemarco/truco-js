/**
 * Makes the app's files smaller, in build-app/ and only there: the website and static/ keep theirs
 * (docs/adr/2027-01-01-the-app-is-packed-smaller-than-the-site.md). `build-app.mjs` runs it.
 *
 * - Pictures: AVIF, no bigger than a phone shows them. They keep their name, `.webp`, so that the
 *   code is the same as the site's: the WebView goes by what is in a picture, not by its name.
 * - An avatar's signals: only the part of the face that changes, over its `base`
 *   ($lib/avatar/face.ts puts one on the other).
 * - The stickers: WebP still, which is all that WhatsApp takes, with more compression.
 * - Music and sounds: Opus at a low rate (needs ffmpeg).
 * - Python, if a game of the app needs it: one pack, with those games (pyodide.mjs).
 */
import { spawn } from "node:child_process";
import { readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { basename, dirname, join, sep } from "node:path";
import sharp from "sharp";
import { FACE, patch } from "./face-patch.ts";
import { packEngine } from "./pyodide.mjs";

/** The side of a whole character in the profile; FACE is a face's, at a table or on the map. */
const PORTRAIT = 512;
const COMIC_WIDTH = 1024;
/** Kilobits per second. */
const MUSIC = 24;
const EFFECTS = 32;

// More effort takes several times longer, here and in the stickers, for a file 5% smaller.
const avif = (image, quality) => image.avif({ quality, effort: 2 }).toBuffer();

/** Every pixel of a face, at the size it is kept. */
const pixels = (image) => sharp(image).resize(FACE, FACE).ensureAlpha().raw().toBuffer();
const RAW_FACE = { raw: { width: FACE, height: FACE, channels: 4 } };

async function avatar(dir) {
  const below = await pixels(join(dir, "base.webp"));
  for (const file of readdirSync(dir).filter((f) => f.startsWith("signal_"))) {
    const signal = await patch(below, await pixels(join(dir, file)));
    writeFileSync(join(dir, file), await avif(sharp(signal, RAW_FACE), 50));
  }
  const portrait = sharp(join(dir, "portrait.webp")).resize(PORTRAIT, PORTRAIT);
  writeFileSync(join(dir, "portrait.webp"), await avif(portrait, 45));
  writeFileSync(join(dir, "base.webp"), await avif(sharp(below, RAW_FACE), 48));
}

async function picture(file, width, quality) {
  const small = await avif(sharp(file).resize({ width, withoutEnlargement: true }), quality);
  if (small.length < statSync(file).size) writeFileSync(file, small);
}

async function sticker(file) {
  const small = await sharp(file, { animated: true })
    .webp({ quality: 55, alphaQuality: 80, effort: 4, smartSubsample: true })
    .toBuffer();
  if (small.length < statSync(file).size) writeFileSync(file, small);
}

const run = (program, args) =>
  new Promise((done, fail) => {
    const child = spawn(program, args, { stdio: ["ignore", "ignore", "pipe"] });
    let said = "";
    child.stderr.on("data", (text) => (said += text));
    child.on("error", fail);
    child.on("close", (code) => (code ? fail(new Error(`${program}: ${said}`)) : done()));
  });

async function sound(file, music) {
  const out = `${file}.opus`;
  const rate = ["-b:a", `${music ? MUSIC : EFFECTS}k`, "-vbr", "on", "-application", "audio"];
  const tags = ["-map_metadata", "-1", "-f", "ogg"];
  await run("ffmpeg", ["-v", "error", "-y", "-i", file, "-c:a", "libopus", ...rate, ...tags, out]);
  if (statSync(out).size < statSync(file).size) renameSync(out, file);
  else rmSync(out);
}

/** What to do with each file of the app, if anything. */
function jobFor(path, file) {
  const [top, next] = path.split(sep);
  if (path.endsWith(".ogg")) {
    const short = path.split(sep).length === 2 && !/^(menu|music|settings)/.test(next);
    return () => sound(file, !short && !["cheers", "victory"].includes(next));
  }
  if (!path.endsWith(".webp")) return null;
  if (top === "avatars") return basename(path) === "base.webp" ? () => avatar(dirname(file)) : null;
  if (top === "stickers") return () => sticker(file);
  if (top === "comics") return () => picture(file, COMIC_WIDTH, 35);
  return () => picture(file, undefined, top === "cards" ? 40 : 45);
}

/** All of it, `games` being those of the app (null: every one), and `python` whether any needs it. */
export async function shrink(out, { python, games }) {
  sharp.concurrency(1);
  const jobs = readdirSync(out, { recursive: true, encoding: "utf8" })
    .map((path) => jobFor(path, join(out, path)))
    .filter(Boolean);
  if (python) jobs.unshift(() => packEngine(join(out, "pyodide"), games));
  const work = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) await job();
  };
  await Promise.all(Array.from({ length: availableParallelism() }, work));
}
