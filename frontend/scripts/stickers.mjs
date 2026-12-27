#!/usr/bin/env node
/**
 * Makes the chat stickers (`pnpm gen-stickers`), from art that is already in the app: run it again
 * after changing an avatar, a card or one of Ignitro's words.
 *
 *   static/stickers/<pack>/*.webp   what WhatsApp takes from the app, and the page shows
 *   static/stickers/packs.json      what each pack has, for the page, Android's StickersProvider
 *                                   and tools/stickers/telegram.py
 *   assets/stickers/<pack>/*.webm   the animated ones for Telegram, which takes no animated WebP
 *
 * The limits are WhatsApp's (https://github.com/WhatsApp/stickers/tree/main/Android) and Telegram's
 * (https://core.telegram.org/stickers); `packs.test.ts` checks the files against them.
 * It needs ffmpeg with VP9, for Telegram's.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { format, resolveConfig } from "prettier";
import sharp from "sharp";
import { CHARACTER_NAMES, CHARACTERS } from "../src/lib/avatar/avatar.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(root, "static", "stickers");
const FOR_TELEGRAM = join(root, "..", "assets", "stickers");
const SIDE = 512;
/** The white line around a sticker, so that it is seen on any chat's background. */
const EDGE = 8;
const TRAY = 96;

/* ---------- Señas: each of the avatars everybody has makes three, with the card it tells ---------- */

/** What each seña does and says, in English: it is what screen readers get in WhatsApp. */
const SENAS = {
  sena_01: {
    cards: ["1-espada"],
    emojis: ["😮", "🗡️"],
    text: "raises both eyebrows: I have the ace of swords.",
  },
  sena_02: { cards: ["1-basto"], emojis: ["😉"], text: "winks: I have the ace of clubs." },
  sena_03: {
    cards: ["7-espada"],
    emojis: ["😏", "🗡️"],
    text: "smirks to one side: I have the seven of swords.",
  },
  sena_04: {
    cards: ["7-oro"],
    emojis: ["😏", "💰"],
    text: "smirks to one side: I have the seven of coins.",
  },
  sena_05: {
    cards: ["3-espada", "3-copa", "3-basto", "3-oro"],
    emojis: ["😬"],
    text: "bites a lip: I have a three.",
  },
  sena_06: {
    cards: ["2-oro", "2-basto", "2-copa", "2-espada"],
    emojis: ["😘"],
    text: "blows a kiss: I have a two.",
  },
  sena_07: {
    cards: ["1-copa", "1-oro"],
    emojis: ["😮", "🍷"],
    text: "opens the mouth: I have a false ace.",
  },
  sena_12: {
    cards: ["6-copa+7-copa", "6-basto+7-basto", "6-oro+7-oro"],
    emojis: ["😤"],
    text: "wrinkles the nose: I have a good envido.",
  },
};
const EACH = 3;

function senas() {
  const names = Object.keys(SENAS);
  const told = {};
  return CHARACTERS.flatMap((who, i) =>
    Array.from({ length: EACH }, (_, j) => {
      const sena = names[(i * EACH + j) % names.length];
      const { cards, emojis, text } = SENAS[sena];
      const turn = (told[sena] = (told[sena] ?? -1) + 1);
      return {
        file: `${who}-${sena.slice(-2)}`,
        emojis,
        text: `${CHARACTER_NAMES[who]} ${text}`,
        draw: () => senaSticker(who, sena, cards[turn % cards.length].split("+")),
      };
    }),
  );
}

async function senaSticker(who, sena, cards) {
  const face = await sharp(join(root, "static", "avatars", who, `${sena}.webp`))
    .resize(452, 452)
    .png()
    .toBuffer();
  const parts = [{ input: face, left: 8, top: SIDE - EDGE - 452 }];
  for (const [i, card] of cards.entries()) {
    const turn = cards.length > 1 ? [-4, 16][i] : 10;
    const input = await sharp(join(root, "static", "cards", `${card}.webp`))
      .resize(116)
      .rotate(turn, { background: "#0000" })
      .png()
      .toBuffer();
    const { width, height } = await sharp(input).metadata();
    const left = SIDE - EDGE - 4 - width - (cards.length - 1 - i) * 62;
    parts.push({ input, left, top: SIDE - EDGE - 4 - height });
  }
  return edged(parts);
}

/** The parts one over the other, with the white line around it all. */
async function edged(parts) {
  const picture = await sharp({
    create: { width: SIDE, height: SIDE, channels: 4, background: "#0000" },
  })
    .composite(parts)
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
  const { status, stderr } = spawnSync(
    "ffmpeg",
    // prettier-ignore
    ["-y", "-v", "error", "-f", "image2pipe", "-framerate", `1000/${FRAME_MS}`, "-c:v", "png", "-i", "-",
      "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", "0", "-crf", "24", "-an",
      "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:v", "+bitexact", file],
    { input: Buffer.concat(frames) },
  );
  if (status !== 0) throw new Error(`ffmpeg: ${stderr}`);
}

/* ---------- The packs ---------- */

// An `id` never changes: WhatsApp knows by it who has the pack.
const PACKS = [
  { id: "senas", name: "Ignitro: señas", tray: "tiburon-02", stickers: senas() },
  { id: "fuego", name: "Ignitro: fuego", tray: "fire", animated: true, stickers: words() },
];

const packs = [];
for (const { id, name, tray, animated = false, stickers } of PACKS) {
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
    stickers: stickers.map(({ file, emojis, text }) => ({ file: `${file}.webp`, emojis, text })),
  });
}
const list = join(OUT, "packs.json");
writeFileSync(
  list,
  await format(JSON.stringify(packs), { ...(await resolveConfig(list)), filepath: list }),
);
console.log(`stickers: ${packs.map((p) => `${p.id} ${p.stickers.length}`).join(", ")}`);
