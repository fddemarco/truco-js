// Draws the mahjong tiles' faces into static/mahjong/, one SVG each. Run with
// `pnpm gen-mahjong` after changing anything here; the output is committed.
//
// <id>.svg       a face (60 x 80, transparent: the table draws the tile under it), ids as in
//                src/lib/mahjong/tiles.ts: d1-d9 círculos, b1-b9 bambúes, c1-c9 caracteres,
//                we ws ww wn winds, dr dg dw dragons, f1-f4 flowers, s1-s4 seasons.
//                ww-en.svg is the west wind with a W: its letter is the only one that changes
//                with the language
// fan-<id>.svg   three whole tiles, for the hub's tile and the game's home
//
// Everything is drawn here except the characters, outlines of an open font in
// mahjong-glyphs.json (tools/art/mahjong_glyphs.py).
//
// `node scripts/mahjong-tiles.mjs --sheet out.png` also renders them all on one sheet.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "..", "static", "mahjong");
const GLYPHS = JSON.parse(readFileSync(join(HERE, "mahjong-glyphs.json"), "utf8"));

const RED = "#b3261e";
const GREEN = "#1f7a43";
const BLUE = "#1f4e8c";
const INK = "#1d2a44";
const GOLD = "#d99a1c";
const IVORY = "#fbf5e4";

const W = 60;
const H = 80;
const round = (n) => Math.round(n * 100) / 100;

/** A character centred at (x, y), `size` units per em. */
const glyph = (char, x, y, size, color) =>
  `<path transform="translate(${x} ${y}) scale(${round(size / 100)})" fill="${color}" d="${GLYPHS[char]}"/>`;
/** The small number or letter in the corner, for whoever doesn't read the characters. */
const index = (char, color) => glyph(char, 9.5, 11, 16, color);

// --- círculos --------------------------------------------------------------------------

function coin(x, y, r, color) {
  return `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${color}"/>
<circle r="${round(r * 0.7)}" fill="none" stroke="${IVORY}" stroke-width="${round(r * 0.16)}"/>
<circle r="${round(r * 0.3)}" fill="${IVORY}"/><circle r="${round(r * 0.13)}" fill="${color}"/></g>`;
}

function bigCoin() {
  const petals = Array.from(
    { length: 12 },
    (_, i) =>
      `<ellipse cy="-15.4" rx="2.7" ry="4.4" fill="${i % 2 ? GOLD : IVORY}" transform="rotate(${i * 30})"/>`,
  ).join("");
  return `<g transform="translate(30 40)"><circle r="23.5" fill="${BLUE}"/>
<circle r="20.8" fill="none" stroke="${IVORY}" stroke-width="1.2"/>${petals}
<circle r="10" fill="${RED}"/><circle r="7.3" fill="none" stroke="${IVORY}" stroke-width="1.4"/>
<circle r="3" fill="${IVORY}"/></g>`;
}

const COINS = {
  2: [
    [30, 22, 13, GREEN],
    [30, 58, 13, BLUE],
  ],
  3: [
    [15, 16, 10, BLUE],
    [30, 40, 10, RED],
    [45, 64, 10, GREEN],
  ],
  4: [
    [17, 22, 11, BLUE],
    [43, 22, 11, GREEN],
    [17, 58, 11, GREEN],
    [43, 58, 11, BLUE],
  ],
  5: [
    [15, 17, 9.6, BLUE],
    [45, 17, 9.6, GREEN],
    [30, 40, 9.6, RED],
    [15, 63, 9.6, GREEN],
    [45, 63, 9.6, BLUE],
  ],
  6: [
    [18, 15, 9.4, GREEN],
    [42, 15, 9.4, GREEN],
    [18, 42, 9.4, RED],
    [42, 42, 9.4, RED],
    [18, 65, 9.4, RED],
    [42, 65, 9.4, RED],
  ],
  7: [
    [12, 11, 7.4, GREEN],
    [30, 19, 7.4, GREEN],
    [48, 27, 7.4, GREEN],
    [19, 48, 8.4, RED],
    [41, 48, 8.4, RED],
    [19, 67, 8.4, RED],
    [41, 67, 8.4, RED],
  ],
  8: [0, 1, 2, 3].flatMap((i) => [
    [18, 12.5 + i * 18.3, 8.4, BLUE],
    [42, 12.5 + i * 18.3, 8.4, BLUE],
  ]),
  9: [GREEN, RED, BLUE].flatMap((c, i) => [12, 30, 48].map((x) => [x, 15 + i * 25, 8.3, c])),
};

// --- bambúes ---------------------------------------------------------------------------

/** A bamboo stick: two joints, centred at (x, y), `h` tall. */
function stick(x, y, h, color, turn = 0, w = 7.6) {
  const a = h / 2;
  const half = w / 2;
  const joint = (from, to) =>
    `<rect x="${-half}" y="${round(from)}" width="${w}" height="${round(to - from)}" rx="${round(half * 0.8)}" fill="${color}"/>`;
  return `<g transform="translate(${x} ${y})${turn ? ` rotate(${turn})` : ""}">${joint(-a, 0.6)}${joint(-0.6, a)}
<path d="M0 ${round(-a + 3)}V-3M0 3V${round(a - 3)}" stroke="${IVORY}" stroke-width="1.5" stroke-linecap="round"/></g>`;
}

const STICKS = {
  2: [
    [30, 22, 29, GREEN],
    [30, 58, 29, BLUE],
  ],
  3: [
    [30, 22, 29, BLUE],
    [17, 58, 29, GREEN],
    [43, 58, 29, GREEN],
  ],
  4: [
    [17, 22, 29, BLUE],
    [43, 22, 29, GREEN],
    [17, 58, 29, GREEN],
    [43, 58, 29, BLUE],
  ],
  5: [
    [13, 22, 29, GREEN],
    [47, 22, 29, BLUE],
    [30, 40, 31, RED],
    [13, 58, 29, BLUE],
    [47, 58, 29, GREEN],
  ],
  6: [15, 30, 45].flatMap((x) => [
    [x, 22, 29, GREEN],
    [x, 58, 29, BLUE],
  ]),
  7: [
    [30, 14.5, 19, RED],
    ...[15, 30, 45].flatMap((x) => [
      [x, 38, 20, x === 30 ? BLUE : GREEN],
      [x, 63, 20, x === 30 ? BLUE : GREEN],
    ]),
  ],
  8: [
    [10, 22, 29, GREEN],
    [50, 22, 29, GREEN],
    [23.5, 22, 27, GREEN, 28],
    [36.5, 22, 27, GREEN, -28],
    [10, 58, 29, BLUE],
    [50, 58, 29, BLUE],
    [23.5, 58, 27, BLUE, -28],
    [36.5, 58, 27, BLUE, 28],
  ],
  9: [14.5, 40, 65.5].flatMap((y) => [
    [14, y, 21, GREEN],
    [30, y, 21, RED],
    [46, y, 21, BLUE],
  ]),
};

/** The one of bambúes is a bird on a branch. */
function bird() {
  return `<path d="M6 66C18 62 40 63 55 58" fill="none" stroke="#7a5230" stroke-width="3" stroke-linecap="round"/>
<path d="M44 61C49 52 54 51 57 51C57 56 52 61 44 61Z" fill="${GREEN}"/>
<path d="M12 65C8 71 9 75 11 77C16 75 17 70 12 65Z" fill="${GREEN}"/>
<path d="M20 46C12 52 7 60 5 70L13 68C17 63 24 58 30 54Z" fill="${BLUE}"/>
<path d="M14 58L9 69M19 54L13 67" stroke="${IVORY}" stroke-width="1"/>
<path d="M29 63V56M35 62.500V55" stroke="${RED}" stroke-width="2" stroke-linecap="round"/>
<path d="M18 46C18 34 26 28 34 27C35 18 42 14 48 17C53 19 54 24 52 29C51 33 50 35 49 39C47 52 38 58 29 57C22 56 18 52 18 46Z" fill="${GREEN}"/>
<path d="M36 55C46 51 48 42 48 36C44 42 38 46 32 47C32 51 33 54 36 55Z" fill="${GOLD}"/>
<path d="M19 45C24 36 33 35 40 37C39 46 31 52 21 51C19 49 19 47 19 45Z" fill="${RED}"/>
<path d="M23 46C28 41 33 40 37 40M25 49C30 47 33 45 36 43" fill="none" stroke="${IVORY}" stroke-width="1.2" stroke-linecap="round"/>
<path d="M53 22L59 24.500L52.5 27Z" fill="${GOLD}"/>
<circle cx="46.5" cy="22.5" r="2.6" fill="${IVORY}"/><circle cx="47" cy="22.5" r="1.4" fill="${INK}"/>
<path d="M38 18C36 13 38 9 40 7C41 10 43 12 44 16Z" fill="${RED}"/>`;
}

// --- flowers and seasons: each group has its own look, since any two of a group match ------

const rose = "#c2407a";
const leaf = (x, y, turn, s = 1, color = GREEN) =>
  `<path transform="translate(${x} ${y}) rotate(${turn}) scale(${s})" d="M0 0C5 -5 12 -5 17 0C12 5 5 5 0 0Z" fill="${color}"/>`;
function blossom(x, y, r, color, petals = 5, heart = GOLD) {
  const each = Array.from(
    { length: petals },
    (_, i) =>
      `<circle cy="${round(-r * 0.62)}" r="${round(r * 0.48)}" fill="${color}" transform="rotate(${round((i * 360) / petals)})"/>`,
  ).join("");
  return `<g transform="translate(${x} ${y})">${each}<circle r="${round(r * 0.3)}" fill="${heart}"/></g>`;
}

const FLOWERS = [
  [
    "梅",
    `<path d="M14 74C18 60 30 56 32 44C34 34 42 28 48 26M29 53C22 50 17 44 15 38" fill="none" stroke="#6b4426" stroke-width="3" stroke-linecap="round"/>
${blossom(33, 42, 10, rose)}${blossom(15, 35, 7.5, rose)}${blossom(48, 25, 8.5, rose)}${blossom(23, 60, 7, rose)}`,
  ],
  [
    "蘭",
    `<path d="M29 75C28 55 18 42 6 40M30 75C30 52 34 38 54 36M31 75C36 62 46 56 56 58M28 75C24 64 16 60 6 62" fill="none" stroke="${GREEN}" stroke-width="3.2" stroke-linecap="round"/>
${blossom(31, 36, 12, rose, 3)}${blossom(44, 52, 7, rose, 3)}`,
  ],
  [
    "菊",
    `<path d="M30 76C31 66 30 60 30 50" stroke="${GREEN}" stroke-width="3" fill="none" stroke-linecap="round"/>
${leaf(31, 69, -28, 1.3)}${leaf(29, 72, 205, 1.3)}
${Array.from({ length: 14 }, (_, i) => `<ellipse cx="0" cy="-12" rx="2.9" ry="7.2" fill="${i % 2 ? rose : "#d9639a"}" transform="translate(30 42) rotate(${round((i * 360) / 14)})"/>`).join("")}
<circle cx="30" cy="42" r="6" fill="${GOLD}"/>`,
  ],
  [
    "竹",
    `<g fill="${GREEN}"><rect x="21" y="58" width="6" height="18" rx="2"/><rect x="21" y="38.5" width="6" height="18" rx="2"/><rect x="21" y="26" width="6" height="11" rx="2"/><rect x="36" y="62" width="5" height="14" rx="2"/><rect x="36" y="45" width="5" height="15.5" rx="2"/></g>
${leaf(27, 38, -35, 1.4)}${leaf(27, 41, 8, 1.4)}${leaf(21, 56, 205, 1.1)}${leaf(41, 60, -30, 0.9)}${blossom(41, 42, 7, rose)}${blossom(17, 45, 6, rose)}`,
  ],
];

/** A landscape in a round window. */
const scene = (id, sky, body) =>
  `<clipPath id="${id}"><circle cx="30" cy="48" r="25"/></clipPath><circle cx="30" cy="48" r="26.5" fill="${BLUE}"/>
<g clip-path="url(#${id})"><rect y="20" width="60" height="60" fill="${sky}"/>${body}</g>`;

const SEASONS = [
  [
    "春",
    scene(
      "a",
      "#cfe8f3",
      `<path d="M0 62C15 52 30 58 60 54V80H0Z" fill="#69b36c"/><path d="M30 62V46" stroke="#6b4426" stroke-width="3.5"/>
<g fill="#ee9fc2"><circle cx="30" cy="38" r="8.5"/><circle cx="22" cy="43" r="6.5"/><circle cx="38" cy="43" r="6.5"/></g>`,
    ),
  ],
  [
    "夏",
    scene(
      "b",
      "#8fd0ee",
      `<circle cx="30" cy="42" r="8.5" fill="#f4b52c"/>${Array.from({ length: 10 }, (_, i) => `<path d="M0 -11.500V-15.5" stroke="#f4b52c" stroke-width="2.4" stroke-linecap="round" transform="translate(30 42) rotate(${i * 36})"/>`).join("")}
<path d="M0 63C10 58 20 58 30 63S50 68 60 63V80H0Z" fill="#2b7fb8"/>`,
    ),
  ],
  [
    "秋",
    scene(
      "c",
      "#f7dfae",
      `<path d="M0 64C20 58 40 62 60 58V80H0Z" fill="#b5762c"/>
<path d="M30 32C34 37 40 35 42 38C41 43 44 47 43 50C38 50 35 55 31 56V64H29V56C25 55 22 50 17 50C16 47 19 43 18 38C20 35 26 37 30 32Z" fill="#d2541e"/>`,
    ),
  ],
  [
    "冬",
    scene(
      "d",
      "#5f86b5",
      `<path d="M4 66L23 38L34 54L41 45L58 66V80H4Z" fill="#dfe9f3"/><path d="M23 38L29.5 47L24 50L20 47L17 47Z" fill="#fff"/><path d="M0 66C20 61 40 66 60 62V80H0Z" fill="#fff"/>
<g fill="#fff"><circle cx="42" cy="33" r="1.7"/><circle cx="14" cy="40" r="1.7"/><circle cx="49" cy="43" r="1.7"/><circle cx="33" cy="29" r="1.7"/></g>`,
    ),
  ],
];

// --- the faces --------------------------------------------------------------------------

const NUMERALS = "一二三四五六七八九";
const faces = {};
faces.d1 = bigCoin();
for (const [n, list] of Object.entries(COINS))
  faces[`d${n}`] = list.map((c) => coin(...c)).join("");
faces.b1 = bird();
for (const [n, list] of Object.entries(STICKS))
  faces[`b${n}`] = list
    .map(([x, y, h, color, turn = 0]) => stick(x, y, h, color, turn, n < 6 ? 9.4 : 7.6))
    .join("");
[...NUMERALS].forEach((char, i) => {
  faces[`c${i + 1}`] =
    index(String(i + 1), INK) + glyph(char, 33, 25, 31, INK) + glyph("萬", 31, 59, 37, RED);
});
const wind = (char, letter) => index(letter, BLUE) + glyph(char, 31, 46, 50, INK);
faces.we = wind("東", "E");
faces.ws = wind("南", "S");
faces.ww = wind("西", "O");
faces["ww-en"] = wind("西", "W");
faces.wn = wind("北", "N");
faces.dr = glyph("中", 30, 40, 58, RED);
faces.dg = glyph("發", 30, 40, 53, GREEN);
faces.dw = `<rect x="10" y="12" width="40" height="56" rx="4" fill="none" stroke="${BLUE}" stroke-width="5"/>
<rect x="17" y="19" width="26" height="42" rx="2" fill="none" stroke="${BLUE}" stroke-width="1.8"/>`;
FLOWERS.forEach(([char, art], i) => {
  faces[`f${i + 1}`] = art + glyph(char, 11, 13, 19, RED);
});
SEASONS.forEach(([char, art], i) => {
  faces[`s${i + 1}`] = art + glyph(char, 11, 13, 19, BLUE);
});

const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>\n`;

/** A whole tile, seen a little from below and the right as on the table. */
const whole = (id) =>
  svg(
    72,
    94,
    `<rect x="6" y="8" width="65" height="85" rx="8" fill="#14532d"/><rect x="4" y="5.5" width="65" height="85" rx="8" fill="#d9c79a"/>
<rect x="1" y="1" width="65" height="85" rx="7" fill="${IVORY}" stroke="#cbb88a"/><g transform="translate(3.5 3.5)">${faces[id]}</g>`,
  );

mkdirSync(OUT, { recursive: true });
for (const [id, body] of Object.entries(faces))
  writeFileSync(join(OUT, `${id}.svg`), svg(W, H, body));
for (const id of ["dr", "b1", "d1"]) writeFileSync(join(OUT, `fan-${id}.svg`), whole(id));

const sheet = process.argv.indexOf("--sheet");
if (sheet > 0) {
  const ids = Object.keys(faces);
  const cols = 9;
  const body = ids
    .map((id, i) => {
      const [x, y] = [6 + (i % cols) * 68, 6 + Math.floor(i / cols) * 90];
      const inner = faces[id]
        .replaceAll(/id="(\w)"/g, `id="$1${id}"`)
        .replaceAll(/url\(#(\w)\)/g, `url(#$1${id})`);
      return `<g transform="translate(${x} ${y})"><rect width="${W}" height="${H}" rx="6" fill="${IVORY}"/>${inner}</g>`;
    })
    .join("");
  const [w, h] = [cols * 68 + 6, Math.ceil(ids.length / cols) * 90 + 6];
  const big = svg(w, h, `<rect width="${w}" height="${h}" fill="#1f5a3a"/>${body}`);
  await sharp(Buffer.from(big), { density: 144 })
    .png()
    .toFile(process.argv[sheet + 1]);
}
