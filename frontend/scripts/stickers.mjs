#!/usr/bin/env node
/**
 * Makes the chat stickers (`pnpm gen-stickers`), from art that is already in the app: run it again
 * after changing an avatar or one of Ignitro's words.
 *
 *   static/stickers/<pack>/*.webp   what WhatsApp takes from the app, and the page shows
 *   static/stickers/packs.json      what each pack has, for the page, Android's StickersProvider
 *                                   and tools/stickers/telegram.py
 *   assets/stickers/<pack>/*.webm   the animated ones for Telegram, which takes no animated WebP
 *
 * The limits are WhatsApp's (https://github.com/WhatsApp/stickers/tree/main/Android) and Telegram's
 * (https://core.telegram.org/stickers); `packs.test.ts` checks the files against them.
 * It needs uv, which draws the avatars without their cards (tools/stickers/avatars.py), and ffmpeg
 * with VP9, for Telegram's.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { format, resolveConfig } from "prettier";
import sharp from "sharp";
import { CHARACTER_LABELS, CHARACTERS } from "../src/lib/avatar/avatar.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(root, "static", "stickers");
const FOR_TELEGRAM = join(root, "..", "assets", "stickers");
const SIDE = 512;
/** The white line around a sticker, so that it is seen on any chat's background. */
const EDGE = 8;
const TRAY = 96;

/* ---------- Signals: each of the avatars everybody has makes three ---------- */

/** What each signal does and says, in English: it is what screen readers get in WhatsApp. */
const SIGNALS = {
  "01": {
    emojis: ["😳", "🤨"],
    text: "raises both eyebrows: the truco sign for the ace of swords.",
  },
  "02": { emojis: ["😉"], text: "winks: the truco sign for the ace of clubs." },
  "03": { emojis: ["😏"], text: "smirks to one side: the truco sign for the seven of swords." },
  "04": {
    emojis: ["😏", "😁"],
    text: "smirks to one side: the truco sign for the seven of coins.",
  },
  "05": { emojis: ["😬"], text: "bites a lip: the truco sign for a three." },
  "06": { emojis: ["😘"], text: "blows a kiss: the truco sign for a two." },
  "07": { emojis: ["😮"], text: "opens the mouth: the truco sign for a false ace." },
  12: { emojis: ["😤", "🙄"], text: "wrinkles the nose: the truco sign for a good envido." },
};
const EACH = 3;

function signals() {
  const names = ["01", "02", "03", "04", "05", "06", "07", "12"];
  const all = CHARACTERS.flatMap((who, i) =>
    Array.from({ length: EACH }, (_, j) => ({ who, signal: names[(i * EACH + j) % names.length] })),
  );
  const drawings = join(root, "..", "assets", "work", "stickers");
  const which = all.map(({ who, signal }) => `${who}-${signal}`);
  run("uv", ["run", join(root, "..", "tools", "stickers", "avatars.py"), drawings, ...which]);
  return all.map(({ who, signal }) => ({
    file: `${who}-${signal}`,
    emojis: SIGNALS[signal].emojis,
    text: `${CHARACTER_LABELS[who].es} ${SIGNALS[signal].text}`,
    draw: () => signalSticker(join(drawings, `${who}-${signal}.svg`)),
  }));
}

/** As big as it fits, standing on the sticker's edge. */
async function signalSticker(drawing) {
  const room = SIDE - 2 * EDGE;
  const face = await sharp(drawing).trim().resize(room, room, { fit: "inside" }).toBuffer();
  const { width, height } = await sharp(face).metadata();
  return edged(face, Math.round((SIDE - width) / 2), SIDE - EDGE - height);
}

/** Run a program, and stop if it fails. */
function run(program, args, input) {
  const { status, stderr, error } = spawnSync(program, args, { input });
  if (status !== 0) throw new Error(`${program}: ${error ?? stderr}`);
}

/** The picture in its place, with the white line around it. */
async function edged(input, left, top) {
  const picture = await sharp({
    create: { width: SIDE, height: SIDE, channels: 4, background: "#0000" },
  })
    .composite([{ input, left, top }])
    .png()
    .toBuffer();
  const alpha = await sharp(picture).extractChannel(3).raw().toBuffer();
  const line = Buffer.alloc(SIDE * SIDE * 4, 255);
  for (let i = 0; i < alpha.length; i++) line[i * 4 + 3] = alpha[i];
  // Each point of the drawing's outline whitens a disc around it, which fades over its last pixel.
  const at = (x, y) => (x < 0 || y < 0 || x >= SIDE || y >= SIDE ? 0 : alpha[y * SIDE + x]);
  for (let y = 0; y < SIDE; y++)
    for (let x = 0; x < SIDE; x++) {
      const own = at(x, y);
      if (!own || Math.min(at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)) === 255)
        continue;
      for (let dy = -EDGE; dy <= EDGE; dy++)
        for (let dx = -EDGE; dx <= EDGE; dx++) {
          if (x + dx < 0 || x + dx >= SIDE || y + dy < 0 || y + dy >= SIDE) continue;
          const i = ((y + dy) * SIDE + x + dx) * 4 + 3;
          const white = own * Math.min(1, EDGE + 0.5 - Math.hypot(dx, dy));
          if (white > line[i]) line[i] = white;
        }
    }
  return sharp(line, { raw: { width: SIDE, height: SIDE, channels: 4 } })
    .composite([{ input: picture }])
    .png()
    .toBuffer();
}

/* ---------- Ignitro's words, burning ---------- */

const WORDS = {
  spicy: ["🌶️", "🔥"],
  hot: ["🥵", "🔥"],
  fire: ["🔥"],
  fireball: ["☄️", "🔥"],
  exhaust: ["😮‍💨", "🔥"],
  inferno: ["😈", "🔥"],
};
/**
 * The drawings have 4 or 6 pictures of each flame, FRAME_MS each: after 12 they are all back at the
 * first one. Every frame has the whole word, because WhatsApp stops on the first.
 */
const FRAMES = 12;
const FRAME_MS = 120;
/** How it shakes, as `print` in lib/cheers/CheerBurst.svelte. */
const SHAKES = [
  [0, 0],
  [0.7, 0],
  [-0.6, 2],
];

const words = () =>
  Object.entries(WORDS).map(([word, emojis]) => ({
    file: word,
    emojis,
    text: `A burning match lights up red lettering, with text that reads "${word[0].toUpperCase()}${word.slice(1)}" in English.`,
    frames: () => burning(word),
  }));

function burning(word) {
  const svg = readFileSync(join(root, "static", "cheers", `${word}.svg`), "utf8");
  const [x, y, width, height] = /viewBox="([^"]+)"/.exec(svg)[1].split(" ").map(Number);
  const inside = svg.slice(svg.indexOf(">") + 1, svg.lastIndexOf("</svg>"));
  const scale = (SIDE - 2 * EDGE) / Math.max(width, height);
  return Promise.all(
    Array.from({ length: FRAMES }, (_, frame) => {
      const [turn, down] = SHAKES[frame % SHAKES.length];
      const drawn = inside
        .replace(/ d="[^"]*">\s*<animate [^>]*values="([^"]+)"[^>]*\/>/g, (_, values) => {
          const all = values.split(";");
          return ` d="${all[frame % all.length]}">`;
        })
        .replace(
          /<g class="spark" style="--x:([-\d.]+)px;--y:([-\d.]+)px;--i:(\d+)">/g,
          (_, dx, dy, i) => {
            // From inside the flame outwards, and gone for the last of its six pictures.
            const step = (frame + Number(i)) % 6;
            const far = step / 4 - 0.6;
            return `<g opacity="${step < 5 ? 1 : 0}" transform="translate(${dx * far} ${dy * far})">`;
          },
        );
      const page = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIDE}" height="${SIDE}" fill-rule="evenodd"><g transform="translate(${SIDE / 2} ${SIDE / 2 + down}) rotate(${turn}) scale(${scale}) translate(${-x - width / 2} ${-y - height / 2})">${drawn}</g></svg>`;
      return sharp(Buffer.from(page)).png().toBuffer();
    }),
  );
}

/** Telegram's: VP9 with transparency, 3 seconds and 256 KB at most, without sound. */
function webm(frames, file) {
  run(
    "ffmpeg",
    // prettier-ignore
    ["-y", "-v", "error", "-f", "image2pipe", "-framerate", `1000/${FRAME_MS}`, "-c:v", "png", "-i", "-",
      "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", "0", "-crf", "24", "-an",
      "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:v", "+bitexact", file],
    Buffer.concat(frames),
  );
}

/* ---------- The packs ---------- */

// An `id` never changes: WhatsApp knows by it who has the pack.
const PACKS = [
  {
    id: "signals",
    name: "Ignitro: signals",
    tray: "shark-02",
    shown: ["shark-02", "maniac-06", "rock-12", "mystic-04"],
    stickers: signals(),
  },
  {
    id: "fire",
    name: "Ignitro: fuego",
    tray: "fire",
    shown: ["fire", "hot", "inferno"],
    animated: true,
    stickers: words(),
  },
];

const packs = [];
for (const { id, name, tray, shown, animated = false, stickers } of PACKS) {
  const out = join(OUT, id);
  for (const dir of animated ? [out, join(FOR_TELEGRAM, id)] : [out]) {
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
  }
  const hash = createHash("sha256");
  const keep = (file, bytes) => {
    hash.update(bytes);
    writeFileSync(join(out, file), bytes);
  };
  for (const { file, draw, frames } of stickers) {
    let first;
    if (animated) {
      const all = await frames();
      first = all[0];
      const moving = sharp(all, { join: { animated: true } });
      keep(
        `${file}.webp`,
        await moving.webp({ quality: 82, delay: all.map(() => FRAME_MS), loop: 0 }).toBuffer(),
      );
      webm(all, join(FOR_TELEGRAM, id, `${file}.webm`));
    } else {
      first = await draw();
      keep(`${file}.webp`, await sharp(first).webp({ quality: 88 }).toBuffer());
    }
    if (file === tray)
      keep("tray.png", await sharp(first).resize(TRAY, TRAY).png({ palette: true }).toBuffer());
  }
  packs.push({
    id,
    name,
    animated,
    // WhatsApp asks for the stickers again when it changes.
    version: hash.digest("hex").slice(0, 12),
    // The few that the app's page shows.
    shown: shown.map((file) => `${file}.webp`),
    stickers: stickers.map(({ file, emojis, text }) => ({ file: `${file}.webp`, emojis, text })),
  });
}
const list = join(OUT, "packs.json");
writeFileSync(
  list,
  await format(JSON.stringify(packs), { ...(await resolveConfig(list)), filepath: list }),
);
console.log(`stickers: ${packs.map((p) => `${p.id} ${p.stickers.length}`).join(", ")}`);
