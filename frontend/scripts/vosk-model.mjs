#!/usr/bin/env node
/**
 * Fetches the small Spanish Vosk model for the voice cantos ($lib/voice) and repacks it
 * the way vosk-browser loads it: a .tar.gz of the model folder, in static/models/ (gitignored).
 *
 *   pnpm vosk-model                 download from alphacephei.com (~39 MB zip)
 *   pnpm vosk-model --from x.zip    repack a zip already on disk
 *
 * Never fails the build: a missing model only means the lab can't load it.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { unzipSync } from "fflate";

const NAME = "vosk-model-small-es-0.42";
const URL = `https://alphacephei.com/vosk/models/${NAME}.zip`;
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "static", "models", `${NAME}.tar.gz`);

/** One ustar header block: a regular file, or a directory (`dir`, size 0). */
function header(path, size, dir = false) {
  const b = Buffer.alloc(512);
  const put = (s, off, len) => b.write(s, off, len, "utf8");
  const oct = (n, len) => n.toString(8).padStart(len - 1, "0") + "\0";
  let name = path;
  let prefix = "";
  if (Buffer.byteLength(name) > 100) {
    const cut = path.lastIndexOf("/", 155);
    prefix = path.slice(0, cut);
    name = path.slice(cut + 1);
  }
  put(name, 0, 100);
  put(oct(dir ? 0o755 : 0o644, 8), 100, 8);
  put(oct(0, 8), 108, 8);
  put(oct(0, 8), 116, 8);
  put(oct(size, 12), 124, 12);
  put(oct(0, 12), 136, 12);
  put("        ", 148, 8);
  put(dir ? "5" : "0", 156, 1);
  put("ustar\0", 257, 6);
  put("00", 263, 2);
  put(prefix, 345, 155);
  let sum = 0;
  for (const byte of b) sum += byte;
  put(oct(sum, 7) + " ", 148, 8);
  return b;
}

/** A tar of the given files, each folder listed before what it holds. */
export function tar(files) {
  const parts = [];
  const dirs = new Set();
  for (const [path, data] of files) {
    const segments = path.split("/").slice(0, -1);
    for (let i = 1; i <= segments.length; i++) {
      const dir = segments.slice(0, i).join("/") + "/";
      if (!dirs.has(dir)) {
        dirs.add(dir);
        parts.push(header(dir, 0, true));
      }
    }
    parts.push(header(path, data.length), Buffer.from(data));
    const pad = (512 - (data.length % 512)) % 512;
    if (pad) parts.push(Buffer.alloc(pad));
  }
  parts.push(Buffer.alloc(1024));
  return Buffer.concat(parts);
}

async function main() {
  const from = process.argv.indexOf("--from");
  if (from === -1 && existsSync(out)) {
    console.log(`vosk-model: ${out} already there`);
    return;
  }
  let zip;
  if (from !== -1) {
    zip = readFileSync(process.argv[from + 1]);
  } else {
    console.log(`vosk-model: downloading ${URL}`);
    const res = await fetch(URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    zip = new Uint8Array(await res.arrayBuffer());
  }
  const entries = Object.entries(unzipSync(zip)).filter(([path]) => !path.endsWith("/"));
  // vosk-browser strips the first path component: keep (or add) one top-level folder.
  const top = entries.every(([p]) => p.startsWith(`${NAME}/`));
  const files = entries.map(([p, d]) => [top ? p : `${NAME}/${p}`, d]);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, gzipSync(tar(files)));
  console.log(`vosk-model: wrote ${out} (${files.length} files)`);
}

main().catch((e) => {
  console.warn(`vosk-model: skipped (${e.message}); the voice cantos won't find the model`);
});
