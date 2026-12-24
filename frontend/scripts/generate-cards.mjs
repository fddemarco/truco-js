// Generates the suit symbols and small UI art into static/.
// Run with `pnpm gen-cards` after changing anything here; the output is committed.
// The cards themselves are raster art: see docs/art-prompts.md and `pnpm import-art`.
//
// static/suits/<suit>.svg            suit symbols for UI use
// static/ui/fosforo.svg              matchstick for the tally scoreboard
// static/ui/bot.svg                  robot badge for bot seats
// static/ui/stats/<key>.svg          medallions for the end-of-partido facts (app/games/stats.py)
// static/favicon.svg, static/ignitro.svg (the app's logo)
// static/ui/arcade-back-*.svg        the decks' backs in the arcade look (src/lib/look)
// static/shop/back-*.svg             the card backs the shop sells (src/lib/shop/items)
// static/ui/wood-grain.webp          the walnut grain of .table-panel and the table's floor
// static/ui/smoke.webp               the smoke around a card a power touched (Modo Fiesta)
// static/icons/icon-*.png, static/apple-touch-icon.png   the installed app's icons, and their
//                                    paths in static/manifest.webmanifest
// android/app/src/main/res/mipmap-*  the icon of the app for phones

import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { APP_LOGO, APP_NAME } from "../src/lib/app.ts";
import { spell } from "../src/lib/hub/matches.ts";

const STATIC = join(dirname(fileURLToPath(import.meta.url)), "..", "static");

const MARKERS = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "src", "lib", "markers.json")),
);
const INK = "#2b2b2b";
const PAPER = "#fbf7ee";
const GOLD = "#e0b43a";
const FONT = "Georgia, 'Times New Roman', serif";

const SUITS = {
  oro: { plural: "oros", color: "#c9961a", dark: "#7d5c0c", accent: "#b3261e" },
  copa: { plural: "copas", color: "#b3261e", dark: "#6e140f", accent: GOLD },
  espada: { plural: "espadas", color: "#1f4e8c", dark: "#11305a", accent: GOLD },
  basto: { plural: "bastos", color: "#2e6b30", dark: "#1a421c", accent: GOLD },
};

// --- suit symbols, centered at the origin, about 100 units tall ---------------------

function oro(s) {
  const rays = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    const [x1, y1, x2, y2] = [13, 13, 21, 21].map(
      (r, k) => (k % 2 ? Math.sin(a) : Math.cos(a)) * r,
    );
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${s.dark}" stroke-width="2.5" stroke-linecap="round"/>`;
  }).join("");
  return `<circle r="36" fill="${s.color}" stroke="${s.dark}" stroke-width="3"/>
<circle r="29" fill="none" stroke="${s.dark}" stroke-width="1.5" stroke-dasharray="3 3"/>
<circle r="24" fill="#e9c35a" stroke="${s.dark}" stroke-width="2"/>
${rays}<circle r="9" fill="${s.accent}" stroke="${s.dark}" stroke-width="2"/>`;
}

function copa(s) {
  return `<path d="M-24 44 Q0 30 24 44 L24 48 L-24 48 Z" fill="${s.color}" stroke="${s.dark}" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M-5 10 L5 10 L6 36 L-6 36 Z" fill="${s.color}" stroke="${s.dark}" stroke-width="2.5"/>
<ellipse cy="22" rx="10" ry="4.5" fill="${GOLD}" stroke="${s.dark}" stroke-width="2"/>
<path d="M-31 -38 L31 -38 C31 -6 16 9 0 11 C-16 9 -31 -6 -31 -38 Z" fill="${s.color}" stroke="${s.dark}" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M-28 -22 C-10 -16 10 -16 28 -22" fill="none" stroke="${GOLD}" stroke-width="4"/>
<circle cy="-6" r="4" fill="${GOLD}" stroke="${s.dark}" stroke-width="1.5"/>
<ellipse cy="-38" rx="31" ry="6" fill="#d9534f" stroke="${s.dark}" stroke-width="2.5"/>`;
}

function espada(s) {
  return `<path d="M0 -52 L7 -40 L7 18 L-7 18 L-7 -40 Z" fill="#d6dde6" stroke="${s.dark}" stroke-width="2.5" stroke-linejoin="round"/>
<line x1="0" y1="-38" x2="0" y2="14" stroke="#98a6b8" stroke-width="2"/>
<path d="M-26 22 C-26 14 -18 16 -14 18 L14 18 C18 16 26 14 26 22 C26 27 20 26 16 25 L-16 25 C-20 26 -26 27 -26 22 Z" fill="${s.color}" stroke="${s.dark}" stroke-width="2.5" stroke-linejoin="round"/>
<rect x="-5" y="25" width="10" height="17" fill="${s.dark}"/>
<path d="M-5 29 L5 32 M-5 34 L5 37" stroke="${GOLD}" stroke-width="1.5"/>
<circle cy="47" r="6" fill="${GOLD}" stroke="${s.dark}" stroke-width="2.5"/>`;
}

function basto(s) {
  return `<path d="M-8 49 C-11 22 -17 -8 -15 -34 C-14 -50 14 -52 15 -36 C17 -8 11 22 8 49 C4 52 -4 52 -8 49 Z" fill="#9a6a3a" stroke="#4e3115" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M-6 -40 C-8 -10 -4 20 -2 44" fill="none" stroke="#b98a55" stroke-width="3" stroke-linecap="round"/>
<ellipse cx="-12" cy="-14" rx="4" ry="3" fill="#4e3115"/>
<ellipse cx="11" cy="4" rx="4" ry="3" fill="#4e3115"/>
<ellipse cx="-8" cy="24" rx="3.5" ry="2.5" fill="#4e3115"/>
<path d="M14 -24 C24 -34 34 -30 36 -26 C30 -20 22 -18 14 -24 Z" fill="${s.color}" stroke="${s.dark}" stroke-width="1.5"/>
<path d="M-13 6 C-24 0 -32 6 -33 10 C-26 14 -19 12 -13 6 Z" fill="${s.color}" stroke="${s.dark}" stroke-width="1.5"/>`;
}

const SYMBOL = { oro, copa, espada, basto };

function symbol(suit, x, y, scale, rotate = 0) {
  const r = rotate ? ` rotate(${rotate})` : "";
  return `<g transform="translate(${x} ${y}) scale(${scale})${r}">${SYMBOL[suit](SUITS[suit])}</g>`;
}

function svg(title, body, { width, height, viewBox }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${width}" height="${height}" role="img">
<title>${title}</title>
${body}
</svg>
`;
}

// --- standalone UI art -------------------------------------------------------------

function suitIcon(suit) {
  return svg(SUITS[suit].plural, SYMBOL[suit](SUITS[suit]), {
    width: 100,
    height: 104,
    viewBox: "-52 -54 104 108",
  });
}

function fosforo() {
  return svg(
    "Fósforo",
    `<rect x="4" y="12" width="4" height="66" rx="1" fill="#e8c88a" stroke="#a07c3c" stroke-width="0.8"/>
<ellipse cx="6" cy="10" rx="4.5" ry="7" fill="#b3261e" stroke="#6e140f" stroke-width="0.8"/>`,
    { width: 12, height: 80, viewBox: "0 0 12 80" },
  );
}

function bot() {
  // A robot head in the table's amber, on a dark disc so it reads over any portrait.
  return svg(
    "Bot",
    `<circle cx="16" cy="16" r="15.5" fill="#1e293b" stroke="#0f172a"/>
<line x1="16" y1="5" x2="16" y2="9" stroke="#fcd34d" stroke-width="2" stroke-linecap="round"/>
<circle cx="16" cy="4.5" r="1.8" fill="#fcd34d"/>
<rect x="7.5" y="9.5" width="17" height="13" rx="3.5" fill="none" stroke="#fcd34d" stroke-width="2"/>
<circle cx="12.5" cy="15.5" r="1.8" fill="#fcd34d"/>
<circle cx="19.5" cy="15.5" r="1.8" fill="#fcd34d"/>
<line x1="5" y1="15.5" x2="7.5" y2="15.5" stroke="#fcd34d" stroke-width="2" stroke-linecap="round"/>
<line x1="24.5" y1="15.5" x2="27" y2="15.5" stroke="#fcd34d" stroke-width="2" stroke-linecap="round"/>
<line x1="12.5" y1="25.5" x2="19.5" y2="25.5" stroke="#fcd34d" stroke-width="2" stroke-linecap="round"/>`,
    { width: 32, height: 32, viewBox: "0 0 32 32" },
  );
}

// The shop's card backs, 400 x 600 as the deck's own and with its margin: cream, and a gold line.
function shopBack(title, ground, drawing, defs = "") {
  return svg(
    title,
    `<defs>${defs}<clipPath id="in"><rect x="34" y="34" width="332" height="532" rx="14"/></clipPath></defs>
<rect width="400" height="600" rx="22" fill="#f8f1de"/><rect x="16" y="16" width="368" height="568" rx="18" fill="none" stroke="#b98a35" stroke-width="3"/>
<g clip-path="url(#in)"><rect width="400" height="600" fill="${ground}"/>${drawing}</g>
<rect x="34" y="34" width="332" height="532" rx="14" fill="none" stroke="#b98a35" stroke-width="4"/>`,
    { width: 400, height: 600, viewBox: "0 0 400 600" },
  );
}
/** The same drawing in both halves, so that the back has no right way up. */
const bothWays = (half) => `<g>${half}</g><g transform="rotate(180 200 300)">${half}</g>`;
const stick = (x1, y1, x2, y2) =>
  `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#4a2c10" stroke-width="20" stroke-linecap="round"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="#f3d491" stroke-width="13" stroke-linecap="round"/><ellipse cx="${x2}" cy="${y2}" rx="15" ry="19" transform="rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI + 90} ${x2} ${y2})" fill="#b3261e" stroke="#4a100c" stroke-width="4"/><circle cx="${x2 - 4}" cy="${y2 - 5}" r="4" fill="#f0867c"/>`;
const SHOP_BACKS = {
  // A bodegón's tablecloth, and two matches crossed on it.
  bodegon: () => {
    const bands = (upright) =>
      Array.from({ length: 11 }, (_, i) => {
        const at = 8 + i * 56;
        return upright
          ? `<rect x="${at}" width="28" height="600"/>`
          : `<rect y="${at}" width="400" height="28"/>`;
      }).join("");
    return shopBack(
      "Mantel de bodegón",
      "#fbf6ea",
      `<g fill="#c0302a" fill-opacity="0.62">${bands(true)}${bands(false)}</g>
<circle cx="200" cy="300" r="118" fill="#fbf6ea" stroke="#8c1f1a" stroke-width="6"/><circle cx="200" cy="300" r="104" fill="none" stroke="#c0302a" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/>
${stick(148, 352, 252, 248)}${stick(252, 352, 148, 248)}`,
    );
  },
  // The dark, and who is in it.
  ojos: () => {
    const pair = (x, y, k, turn = 0) =>
      `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${[-1, 1]
        .map(
          (s) =>
            `<g transform="translate(${s * 34} 0)"><ellipse rx="44" ry="34" fill="url(#glow)"/><path transform="scale(${s} 1)" d="M26-13C13-23-3-20-13-10C-21-2-21 8-16 13C-7 20 8 20 16 11C23 5 26-5 26-13Z" fill="url(#iris)" stroke="#050308" stroke-width="2.500"/><ellipse cx="${s}" rx="4" ry="14" fill="#050308"/><circle cx="${s + 5}" cy="-8" r="3" fill="#fff"/></g>`,
        )
        .join("")}</g>`;
    const star = (x, y, r) =>
      `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="#f4e3a8"/>`;
    return shopBack(
      "Ojos de Nocturna",
      "url(#night)",
      bothWays(
        `<path d="M262 92A46 46 0 1 0 306 158A38 38 0 1 1 262 92Z" fill="#f4e3a8"/>${pair(178, 222, 1.7, -4)}${pair(92, 128, 0.6, 8)}${pair(322, 270, 0.55, 6)}
${star(78, 72, 9)}${star(150, 62, 6)}${star(210, 118, 8)}${star(338, 78, 7)}${star(60, 232, 7)}${star(340, 216, 8)}${star(120, 172, 5)}`,
      ),
      `<radialGradient id="night" cx="0.5" cy="0.5" r="0.75"><stop offset="0" stop-color="#332c57"/><stop offset="1" stop-color="#0d0a18"/></radialGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#b4f25a" stop-opacity="0.55"/><stop offset="1" stop-color="#b4f25a" stop-opacity="0"/></radialGradient>
<linearGradient id="iris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fb32f"/><stop offset="0.6" stop-color="#b4ec55"/><stop offset="1" stop-color="#e2ff9a"/></linearGradient>`,
    );
  },
  // An old kitchen's tiles.
  azulejos: () => {
    const T = 83;
    const petals = [0, 90, 180, 270]
      .map(
        (a) =>
          `<path transform="rotate(${a})" d="M0-5C-15-16-11-31 0-38C11-31 15-16 0-5Z" fill="#1f5fa8"/><path transform="rotate(${a})" d="M0-12C-6-19-5-26 0-31C5-26 6-19 0-12Z" fill="#9cc8ee"/>`,
      )
      .join("");
    const corners = [0, 90, 180, 270]
      .map(
        (a) =>
          `<path transform="rotate(${a})" d="M-41.500-41.500H-14A27.500 27.500 0 0 1-41.500-14Z" fill="#17427c"/><path transform="rotate(${a})" d="M-41.500-41.500H-24A17.500 17.500 0 0 1-41.500-24Z" fill="#e7b23c"/>`,
      )
      .join("");
    const tiles = [];
    for (let row = 0; row < 7; row++)
      for (let col = 0; col < 4; col++)
        tiles.push(`<use href="#tile" x="${34 + T * (col + 0.5)}" y="${300 + T * (row - 3)}"/>`);
    return shopBack(
      "Azulejos",
      "#f4f7fb",
      tiles.join(""),
      `<g id="tile"><rect x="-41.500" y="-41.500" width="83" height="83" fill="#f4f7fb" stroke="#b9cbe0" stroke-width="2"/>${corners}${petals}<circle r="7" fill="#e7b23c" stroke="#17427c" stroke-width="2.500"/></g>`,
    );
  },
  // The flag's sun, between its two blues.
  sol: () => {
    const rays = Array.from({ length: 32 }, (_, i) => {
      const a = `rotate(${(i * 360) / 32})`;
      return i % 2
        ? `<path transform="${a}" d="M-6-52C-13-74 9-86-1-112C16-90-3-74 7-52Z"/>`
        : `<path transform="${a}" d="M-6-52L0-118L6-52Z"/>`;
    }).join("");
    const waves = Array.from({ length: 5 }, (_, i) => {
      const y = 62 + i * 27;
      return `<path d="M20 ${y}q22.500-15 45 0t45 0t45 0t45 0t45 0t45 0t45 0t45 0" fill="none" stroke="#fff" stroke-opacity="0.55" stroke-width="4"/>`;
    }).join("");
    return shopBack(
      "Sol de mayo",
      "#fdfcf7",
      `${bothWays(`<rect width="400" height="184" fill="#6cb0e2"/><rect y="184" width="400" height="6" fill="#b98a35"/>${waves}`)}
<g transform="translate(200 300)"><g fill="#f0b429" stroke="#8a5a10" stroke-width="2.500" stroke-linejoin="round">${rays}<circle r="54"/></g><g fill="none" stroke="#8a5a10" stroke-width="3.500" stroke-linecap="round"><path d="M-24-12q9-8 18 0M6-12q9-8 18 0M-15 20q15 11 30 0M0-8v16q-6 3-8 0"/></g><circle cx="-15" cy="-5" r="3.500" fill="#8a5a10"/><circle cx="15" cy="-5" r="3.500" fill="#8a5a10"/></g>`,
    );
  },
};

// The app's icon, in the browser's tab and on the phone's home screen: the app's name in lit
// matches, and Nocturna's green eyes in the dark behind it (src/lib/mascots). The night fills a
// rounded tile, or the whole square (`square`) where the phone cuts the corners itself. `safe`:
// a maskable icon, which may be cut to its middle 80% circle, so the name stays inside it.
// `margin`: more night around it, for Android's own icon, which shows only the middle two thirds.
function appIcon({ square = false, safe = false, margin = 0 } = {}) {
  const all = 100 + 2 * margin;
  const eye = (side) =>
    `<g transform="translate(${50 + side * 24.5} ${safe ? 38 : 35}) scale(${safe ? 1.25 : 1.45})"><ellipse rx="24" ry="19" fill="url(#glow)"/>
<path transform="scale(${side} 1)" d="M16 -8 C8 -14 -2 -12 -8 -6 C-13 -1 -13 5 -10 8 C-4 12 5 12 10 7 C14 3 16 -3 16 -8 Z" fill="url(#iris)" stroke="#050308" stroke-width="1.5"/>
<ellipse cx="${side}" cy="-1" rx="2.4" ry="9" fill="#050308"/><circle cx="${side + 3.4}" cy="-5.5" r="1.8" fill="#fff"/></g>`;
  return svg(
    APP_NAME,
    `<defs><radialGradient id="night" cx="0.5" cy="0.4" r="0.8"><stop offset="0" stop-color="#2a2540"/><stop offset="0.6" stop-color="#15121f"/><stop offset="1" stop-color="#08060d"/></radialGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#b4f25a" stop-opacity="0.55"/><stop offset="1" stop-color="#b4f25a" stop-opacity="0"/></radialGradient>
<radialGradient id="iris" cx="0.5" cy="0.62" r="0.7"><stop offset="0" stop-color="#e6ff9c"/><stop offset="0.45" stop-color="#a9e64a"/><stop offset="1" stop-color="#4f9422"/></radialGradient>
<g id="flame"><path d="M0 -0.5 C0.06 -0.3 0.24 -0.18 0.24 0.04 C0.24 0.2 0.13 0.29 0 0.29 S-0.24 0.2 -0.24 0.04 C-0.24 -0.18 -0.06 -0.3 0 -0.5 Z" fill="#ff8a1c" stroke="#7a2608" stroke-width="0.05"/><path d="M0 -0.22 C0.03 -0.1 0.12 -0.03 0.12 0.08 C0.12 0.17 0.07 0.21 0 0.21 S-0.12 0.17 -0.12 0.08 C-0.12 -0.03 -0.03 -0.1 0 -0.22 Z" fill="#fff0b0"/></g>
<clipPath id="tile"><rect x="${-margin}" y="${-margin}" width="${all}" height="${all}" rx="${square ? 0 : 22}"/></clipPath></defs>
<g clip-path="url(#tile)"><rect x="${-margin}" y="${-margin}" width="${all}" height="${all}" fill="url(#night)"/>
${eye(-1)}${eye(1)}
${safe ? litName(17, 57, 66) : litName(7, 58, 86)}</g>`,
    { width: 100, height: 100, viewBox: `${-margin} ${-margin} ${all} ${all}` },
  );
}

/** The app's name in lit matches, `wide` across from (x, y): its letters taller than the hub's,
 * to be read small. */
function litName(x, y, wide) {
  const TALLER = 1.3;
  const { matches, width } = spell(APP_NAME);
  const [left, top] = [0.2, 0.8]; // the room spell leaves around the letters
  const n = (v) => v.toFixed(2);
  const down = (v) => n((v - top) * TALLER);
  const sticks = matches
    .map((m) => `M${n(m.x1 - left)} ${down(m.y1)}L${n(m.x2 - left)} ${down(m.y2)}`)
    .join("");
  const flames = matches
    .map((m) => `<use href="#flame" x="${n(m.x2 - left)}" y="${down(m.y2)}"/>`)
    .join("");
  return `<g transform="translate(${x} ${y}) scale(${(wide / (width - 2 * left)).toFixed(3)})" fill="none"><path d="${sticks}" stroke="#0d0508" stroke-width="0.5" stroke-linecap="round"/><path d="${sticks}" stroke="#ffd58c" stroke-width="0.3"/><path d="${sticks}" stroke="#fff1c9" stroke-width="0.1"/>${flames}</g>`;
}

// The app's name laid out with matches, the same ones as the hub's title by day, drawn a little
// thicker because the logo is small.
function appLogo() {
  const { matches, width, height } = spell(APP_NAME);
  const top = 0.55; // the room a title leaves for accents, which the name doesn't have
  const n = (x) => x.toFixed(2);
  const sticks = matches.map((m) => `M${n(m.x1)} ${n(m.y1)}L${n(m.x2)} ${n(m.y2)}`).join("");
  const heads = matches
    .map((m) => {
      const turn = (Math.atan2(m.y2 - m.y1, m.x2 - m.x1) * 180) / Math.PI;
      return `<ellipse rx="0.19" ry="0.135" transform="translate(${n(m.x2)} ${n(m.y2)}) rotate(${n(turn)})"/>`;
    })
    .join("");
  const [w, h] = [width, height - top];
  return svg(
    APP_NAME,
    `<path d="${sticks}" fill="none" stroke="#4a200c" stroke-width="0.21"/>
<g fill="#c01f10" stroke="#4a0d06" stroke-width="0.025">${heads}</g>`,
    { width: Math.round((72 * w) / h), height: 72, viewBox: `0 ${top} ${n(w)} ${n(h)}` },
  );
}

// The wood of the table's panels: horizontal growth rings bent into a flowing walnut figure by
// low-frequency noise, fine pores on top and a soft sheen. Painted here once into a WebP
// (ui/wood-grain.webp), never by the browser: as an SVG background its noise filters ran again
// on every repaint. The tile repeats without a seam in both directions, so the CSS shows it at
// one fixed size and a panel that grows or shrinks never rescales it: the noise wraps around
// the tile and the rings' period divides it.
const WOOD = 1200;
const RING = 24;
/** A ring's bands down its period, in px: [where it ends, its colour]. */
const RING_BANDS = [
  [9.4, "#7b4a21"],
  [10.8, "#4e2c11"],
  [15.6, "#8d5a2b"],
  [16.4, "#6a3d1a"],
  [RING, "#8d5a2b"],
];

/** Gradient noise, about -1 to 1, at (u, v) from 0 to 1, `across` by `down` cells over a tile
 * that it wraps around; each octave doubles the cells and halves the weight. */
function tileNoise(across, down, octaves, seed) {
  const gradient = (octave, i, j) => {
    let h = Math.imul(i + 1, 374761393) ^ Math.imul(j + 1, 668265263);
    h = Math.imul(h ^ (h >>> 13) ^ Math.imul(seed * 31 + octave, 1274126177), 1103515245);
    const angle = ((h ^ (h >>> 16)) >>> 0) * ((2 * Math.PI) / 2 ** 32);
    return [Math.cos(angle), Math.sin(angle)];
  };
  const smooth = (t) => t * t * (3 - 2 * t);
  const layers = Array.from({ length: octaves }, (_, o) => {
    const [cols, rows] = [across * 2 ** o, down * 2 ** o];
    const grid = Array.from({ length: rows }, (_, j) =>
      Array.from({ length: cols }, (_, i) => gradient(o, i, j)),
    );
    return { cols, rows, grid, weight: 2 ** -o };
  });
  return (u, v) => {
    let sum = 0;
    for (const { cols, rows, grid, weight } of layers) {
      const [i, j] = [Math.floor(u * cols), Math.floor(v * rows)];
      const [fx, fy] = [u * cols - i, v * rows - j];
      const corner = (di, dj) => {
        const [gx, gy] = grid[(j + dj) % rows][(i + di) % cols];
        return gx * (fx - di) + gy * (fy - dj);
      };
      const top = corner(0, 0) + (corner(1, 0) - corner(0, 0)) * smooth(fx);
      const bottom = corner(0, 1) + (corner(1, 1) - corner(0, 1)) * smooth(fx);
      sum += weight * (top + (bottom - top) * smooth(fy));
    }
    return sum;
  };
}

/** The wood tile's pixels, RGB. */
function wood() {
  const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
  const bands = RING_BANDS.map(([end, colour]) => [end, rgb(colour)]);
  const ringAt = (y) => bands.find(([end]) => ((y % RING) + RING) % RING < end)[1];
  const warp = tileNoise(3, 11, 3, 11);
  const pores = tileNoise(4, 600, 1, 5);
  const tone = tileNoise(2, 10, 2, 2);
  const mix = (from, to, share) => from + (to - from) * Math.min(1, Math.max(0, share));
  const pixels = Buffer.alloc(WOOD * WOOD * 3);
  const SAMPLES = 4; // per pixel, down the rings, so their thin lines stay smooth
  for (let y = 0; y < WOOD; y++) {
    for (let x = 0; x < WOOD; x++) {
      const [u, v] = [x / WOOD, y / WOOD];
      const bend = 52 * warp(u, v);
      const sheen = 0.03 + 0.42 * tone(u, v);
      const pore = 1.1 * pores(u, v) - 0.12;
      const sum = [0, 0, 0];
      for (let s = 0; s < SAMPLES; s++) {
        ringAt(y + s / SAMPLES + bend).forEach((c, k) => (sum[k] += c / SAMPLES));
      }
      sum.forEach((c, k) => {
        const lit = mix(c, [224, 176, 120][k], sheen);
        pixels[(y * WOOD + x) * 3 + k] = Math.round(mix(lit, [84, 48, 22][k], pore));
      });
    }
  }
  return pixels;
}

// The wisp of smoke around a card a power touched (party/CardSmoke.svelte): a soft oval broken
// up by noise, as a mask over the power's colour. Painted here once, so the browser has no
// noise filter to run for every such card.
const SMOKE = { width: 192, height: 256 };

/** The smoke's pixels, RGBA: only the alpha counts. */
function smoke() {
  const { width, height } = SMOKE;
  const [dx, dy] = [tileNoise(5, 6, 3, 7), tileNoise(5, 6, 3, 23)];
  const pixels = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [u, v] = [x / width, y / height];
      const across = 2 * u - 1 + 0.24 * dx(u, v);
      const down = 2 * v - 1 + 0.2 * dy(u, v);
      // Solid to the middle, gone before the image's edge.
      const edge = Math.min(1, Math.max(0, (1.02 - Math.hypot(across, down)) / 0.5));
      const rim = Math.min(1, 8 * Math.min(u, v, 1 - u, 1 - v));
      pixels[(y * width + x) * 4 + 3] = Math.round(255 * edge * rim);
    }
  }
  return pixels;
}

// --- end-of-partido medallions: a gold-rimmed disc of dark wood, one glyph each ----------

const AMBER = "#fcd34d";
const EMBER = "#f59e0b";

function card(x, y, w, h, rot, inner = "") {
  return `<g transform="rotate(${rot} ${x + w / 2} ${y + h})"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.5" fill="${PAPER}" stroke="${INK}" stroke-width="1.2"/>${inner}</g>`;
}

const STAT_GLYPHS = {
  // a deck: how many manos
  manos: `${card(19, 18, 18, 26, 0, `<rect x="22" y="21" width="12" height="20" rx="1.5" fill="#7c2d12"/>`)}
${card(23, 20, 18, 26, 8, `<rect x="26" y="23" width="12" height="20" rx="1.5" fill="#7c2d12"/>`)}
${card(27, 22, 18, 26, 16, symbol("oro", 36, 35, 0.11))}`,
  // a horseshoe, ends up, and a sparkle
  luckiest: `<path d="M20 20 v10 a12 12 0 0 0 24 0 v-10" fill="none" stroke="${AMBER}" stroke-width="6" stroke-linecap="round"/>
<g fill="#78350f"><circle cx="20" cy="25" r="1.3"/><circle cx="44" cy="25" r="1.3"/><circle cx="23" cy="37" r="1.3"/><circle cx="41" cy="37" r="1.3"/><circle cx="32" cy="42" r="1.3"/></g>
<path d="M45 13 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6 z" fill="#fff7d6"/>`,
  // a rain cloud
  unluckiest: `<path d="M21 36 a7 7 0 0 1 1 -14 a10 10 0 0 1 19 -2 a8 8 0 0 1 2 16 z" fill="#cbd5e1" stroke="#64748b" stroke-width="1.5"/>
<g stroke="#7dd3fc" stroke-width="2.5" stroke-linecap="round"><line x1="24" y1="41" x2="22" y2="47"/><line x1="32" y1="41" x2="30" y2="49"/><line x1="40" y1="41" x2="38" y2="47"/></g>`,
  // three cards fanned, under a crown
  strongest_hand: `${card(18, 24, 14, 21, -18, symbol("espada", 25, 34, 0.1))}
${card(25, 22, 14, 21, 0, symbol("basto", 32, 32, 0.1))}
${card(32, 24, 14, 21, 18, symbol("espada", 39, 34, 0.1))}
<path d="M24 19 l2 -7 4 4 2 -6 2 6 4 -4 2 7 z" fill="${AMBER}" stroke="#92400e" stroke-width="1"/>`,
  // two cards of one suit: the tanto
  best_tanto: `${card(19, 18, 16, 25, -10, symbol("copa", 27, 30, 0.12))}
${card(29, 18, 16, 25, 10, symbol("copa", 37, 30, 0.12))}
<text x="32" y="53" text-anchor="middle" font-family="${FONT}" font-size="10" font-weight="bold" fill="${AMBER}">33</text>`,
  // a carnival mask: the faroles
  liar: `<path d="M14 26 q18 -8 36 0 q0 12 -10 13 q-5 0 -8 -5 q-3 5 -8 5 q-10 -1 -10 -13 z" fill="#a855f7" stroke="#3b0764" stroke-width="1.5"/>
<ellipse cx="24.5" cy="29" rx="4" ry="2.6" fill="#1c1006"/><ellipse cx="39.5" cy="29" rx="4" ry="2.6" fill="#1c1006"/>
<path d="M50 26 q6 -8 3 -14" fill="none" stroke="${AMBER}" stroke-width="2" stroke-linecap="round"/>`,
  // a crown
  envido_king: `<path d="M16 42 l-2 -20 9 8 9 -13 9 13 9 -8 -2 20 z" fill="${AMBER}" stroke="#92400e" stroke-width="1.5" stroke-linejoin="round"/>
<rect x="16" y="42" width="32" height="5" rx="1.5" fill="${EMBER}" stroke="#92400e" stroke-width="1.2"/>
<circle cx="32" cy="34" r="2.6" fill="#b3261e"/><circle cx="23" cy="36" r="1.8" fill="#1f4e8c"/><circle cx="41" cy="36" r="1.8" fill="#2e6b30"/>`,
  // a trophy
  rondas: `<path d="M22 15 h20 v9 a10 10 0 0 1 -20 0 z" fill="${AMBER}" stroke="#92400e" stroke-width="1.5"/>
<path d="M22 18 h-5 a5 5 0 0 0 6 9 M42 18 h5 a5 5 0 0 1 -6 9" fill="none" stroke="${AMBER}" stroke-width="2.2"/>
<rect x="29.5" y="33" width="5" height="7" fill="${EMBER}"/><rect x="23" y="40" width="18" height="6" rx="1.5" fill="${EMBER}" stroke="#92400e" stroke-width="1.2"/>`,
  // a megaphone and its noise
  loudest: `<path d="M16 28 v8 h6 l14 9 v-26 l-14 9 z" fill="${AMBER}" stroke="#92400e" stroke-width="1.5" stroke-linejoin="round"/>
<rect x="19" y="36" width="5" height="9" rx="1.5" fill="${EMBER}"/>
<g fill="none" stroke="#fff7d6" stroke-width="2.2" stroke-linecap="round"><path d="M41 26 q3 6 0 12"/><path d="M45 22 q6 10 0 20"/><path d="M49 18 q9 14 0 28"/></g>`,
  // a shield
  prudent: `<path d="M32 13 l15 5 v10 c0 11 -7 18 -15 22 c-8 -4 -15 -11 -15 -22 v-10 z" fill="#2e6b30" stroke="#86efac" stroke-width="1.8"/>
<path d="M25 31 l5 5 10 -11" fill="none" stroke="#fff7d6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
};

function medallion(key) {
  return svg(
    key,
    `<defs><linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset="0.5" stop-color="${EMBER}"/><stop offset="1" stop-color="#92400e"/></linearGradient>
<radialGradient id="wood" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#5b3418"/><stop offset="1" stop-color="#24140a"/></radialGradient></defs>
<circle cx="32" cy="32" r="30" fill="url(#rim)"/>
<circle cx="32" cy="32" r="26" fill="url(#wood)" stroke="#1c1006" stroke-width="1"/>
${STAT_GLYPHS[key]}`,
    { width: 64, height: 64, viewBox: "0 0 64 64" },
  );
}

// --- markers: 30 badges that tell bots apart, worn over a bot's picture ----------------------
// Keys and colours in src/lib/markers.json (the backend keeps the keys too: app/games/markers.py).

const MARK = "#fff7d6";
const MARKER_GLYPHS = {
  estrella: `<path d="M16 6.5 l2.6 5.6 6.1 .7 -4.5 4.2 1.2 6 -5.4 -3 -5.4 3 1.2 -6 -4.5 -4.2 6.1 -.7 z" fill="${MARK}"/>`,
  luna: `<path d="M19.5 7.5 a9 9 0 1 0 5 14.5 a7.2 7.2 0 1 1 -5 -14.5 z" fill="${MARK}"/>`,
  sol: `<circle cx="16" cy="16" r="4.6" fill="${MARK}"/><g stroke="${MARK}" stroke-width="2" stroke-linecap="round"><line x1="16" y1="6" x2="16" y2="8.5"/><line x1="16" y1="23.5" x2="16" y2="26"/><line x1="6" y1="16" x2="8.5" y2="16"/><line x1="23.5" y1="16" x2="26" y2="16"/><line x1="8.9" y1="8.9" x2="10.7" y2="10.7"/><line x1="21.3" y1="21.3" x2="23.1" y2="23.1"/><line x1="8.9" y1="23.1" x2="10.7" y2="21.3"/><line x1="21.3" y1="10.7" x2="23.1" y2="8.9"/></g>`,
  corazon: `<path d="M16 25 C9 19.5 6.5 16.5 6.5 12.8 a4.8 4.8 0 0 1 9.5 -1.4 a4.8 4.8 0 0 1 9.5 1.4 C25.5 16.5 23 19.5 16 25 z" fill="${MARK}"/>`,
  diamante: `<path d="M16 6 l7.5 10 -7.5 10 -7.5 -10 z" fill="${MARK}"/>`,
  pica: `<path d="M16 6.5 C11 11.5 7.5 14 7.5 17.3 a4 4 0 0 0 7 2.6 l-1.5 4.6 h6 l-1.5 -4.6 a4 4 0 0 0 7 -2.6 C24.5 14 21 11.5 16 6.5 z" fill="${MARK}"/>`,
  trebol: `<g fill="${MARK}"><circle cx="16" cy="11" r="4"/><circle cx="11" cy="17" r="4"/><circle cx="21" cy="17" r="4"/><path d="M16 15 l2 10 h-4 z"/></g>`,
  rayo: `<path d="M18.5 5.5 l-9 12 h5.5 l-2 9 9 -12 h-5.5 z" fill="${MARK}"/>`,
  llama: `<path d="M16 5.5 c1 4.5 6.5 7 6.5 13 a6.5 6.5 0 0 1 -13 0 c0 -3 1.5 -5 3 -6.5 c0 2.5 1 4 2.5 4.5 c-1 -4 -.5 -7.5 1 -11 z" fill="${MARK}"/>`,
  gota: `<path d="M16 6 c3.5 5 7 8.5 7 12.5 a7 7 0 0 1 -14 0 c0 -4 3.5 -7.5 7 -12.5 z" fill="${MARK}"/>`,
  hoja: `<path d="M8 24 c0 -10 6 -16 17 -17 c-.5 11 -6.5 17 -17 17 z" fill="${MARK}"/><path d="M8 24 l10 -10" stroke="#00000055" stroke-width="1.4" stroke-linecap="round"/>`,
  corona: `<path d="M7 21.5 l-1 -11 5.5 4.5 4.5 -7 4.5 7 5.5 -4.5 -1 11 z" fill="${MARK}"/><rect x="7" y="22.5" width="18" height="3" rx="1" fill="${MARK}"/>`,
  ancla: `<g fill="none" stroke="${MARK}" stroke-width="2.2" stroke-linecap="round"><circle cx="16" cy="8.5" r="2.3"/><line x1="16" y1="10.8" x2="16" y2="25"/><line x1="11.5" y1="14" x2="20.5" y2="14"/><path d="M8.5 18.5 a7.5 7.5 0 0 0 15 0"/></g>`,
  escudo: `<path d="M16 6 l8.5 3 v6 c0 5.5 -3.8 9 -8.5 11 c-4.7 -2 -8.5 -5.5 -8.5 -11 v-6 z" fill="${MARK}"/>`,
  llave: `<g fill="none" stroke="${MARK}" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="4"/><line x1="14" y1="14" x2="24.5" y2="24.5"/><line x1="20" y1="20" x2="17.5" y2="22.5"/><line x1="23" y1="23" x2="20.5" y2="25.5"/></g>`,
  ojo: `<path d="M5.5 16 c5.5 -8 15.5 -8 21 0 c-5.5 8 -15.5 8 -21 0 z" fill="${MARK}"/><circle cx="16" cy="16" r="3.6" fill="#1c1006"/>`,
  campana: `<path d="M16 6.5 c-4.5 0 -7 3.5 -7 8 v4 l-2 3 h18 l-2 -3 v-4 c0 -4.5 -2.5 -8 -7 -8 z" fill="${MARK}"/><circle cx="16" cy="24.2" r="2.1" fill="${MARK}"/>`,
  bandera: `<line x1="9" y1="6" x2="9" y2="26" stroke="${MARK}" stroke-width="2.2" stroke-linecap="round"/><path d="M10 7 h14 l-3.5 4.5 3.5 4.5 h-14 z" fill="${MARK}"/>`,
  diana: `<circle cx="16" cy="16" r="9.5" fill="none" stroke="${MARK}" stroke-width="2.2"/><circle cx="16" cy="16" r="5.3" fill="none" stroke="${MARK}" stroke-width="2.2"/><circle cx="16" cy="16" r="1.8" fill="${MARK}"/>`,
  triangulo: `<path d="M16 6.5 l10 17.5 h-20 z" fill="${MARK}"/>`,
  hexagono: `<path d="M16 6 l8.7 5 v10 l-8.7 5 -8.7 -5 v-10 z" fill="${MARK}"/>`,
  cruz: `<path d="M13 6.5 h6 v6.5 h6.5 v6 h-6.5 v6.5 h-6 v-6.5 h-6.5 v-6 h6.5 z" fill="${MARK}"/>`,
  ola: `<g fill="none" stroke="${MARK}" stroke-width="2.4" stroke-linecap="round"><path d="M6 12 q2.5 -3 5 0 t5 0 t5 0 t5 0"/><path d="M6 17 q2.5 -3 5 0 t5 0 t5 0 t5 0"/><path d="M6 22 q2.5 -3 5 0 t5 0 t5 0 t5 0"/></g>`,
  montana: `<path d="M5.5 24.5 l7.5 -13 4 6.5 3 -4.5 6.5 11 z" fill="${MARK}"/>`,
  arbol: `<path d="M16 5.5 l6 8 h-3 l5 7 h-16 l5 -7 h-3 z" fill="${MARK}"/><rect x="14.5" y="20.5" width="3" height="5" fill="${MARK}"/>`,
  pez: `<path d="M6.5 16 c4 -6 11 -6.5 15 0 c-4 6.5 -11 6 -15 0 z M21 16 l5 -4.5 v9 z" fill="${MARK}"/><circle cx="11" cy="15" r="1.3" fill="#1c1006"/>`,
  pajaro: `<path d="M5.5 13 c3.5 -2 7.5 -1 10.5 3 c3 -4 7 -5 10.5 -3 c-4 .5 -7.5 3.5 -10.5 9 c-3 -5.5 -6.5 -8.5 -10.5 -9 z" fill="${MARK}"/>`,
  herradura: `<path d="M10 8 v8 a6 6 0 0 0 12 0 v-8" fill="none" stroke="${MARK}" stroke-width="4" stroke-linecap="round"/>`,
  nota: `<path d="M13 21 v-13.5 l11 -2.5 v13" fill="none" stroke="${MARK}" stroke-width="2.2" stroke-linejoin="round"/><ellipse cx="10.5" cy="21.5" rx="3.3" ry="2.6" fill="${MARK}"/><ellipse cx="21.5" cy="18.5" rx="3.3" ry="2.6" fill="${MARK}"/>`,
  flor: `<g fill="${MARK}"><circle cx="16" cy="10" r="3.8"/><circle cx="21.7" cy="14.2" r="3.8"/><circle cx="19.5" cy="21" r="3.8"/><circle cx="12.5" cy="21" r="3.8"/><circle cx="10.3" cy="14.2" r="3.8"/></g><circle cx="16" cy="16" r="2.8" fill="#fcd34d"/>`,
};

function marker(key, color) {
  return svg(
    key,
    `<circle cx="16" cy="16" r="15" fill="${color}" stroke="${MARK}" stroke-width="1.6"/>
${MARKER_GLYPHS[key]}`,
    { width: 32, height: 32, viewBox: "0 0 32 32" },
  );
}

// --- the arcade look's card backs ---------------------------------------------------

/**
 * A card's back in square pixels (src/lib/look): a pale edge, a lattice of diamonds and a sun in
 * the middle, the same upside down. 24 × 36 pixels, each a unit of the SVG.
 */
function arcadeBack({ field, line, sun }) {
  const [w, h] = [24, 36];
  const colour = (x, y) => {
    const edge = Math.min(x, y, w - 1 - x, h - 1 - y);
    if (edge === 0) return "#f4ecd8";
    if (edge === 1) return field;
    if (edge === 2) return line;
    // from the middle of the card, in pixels: 0.5, 1.5...
    const [dx, dy] = [Math.abs(x - (w - 1) / 2), Math.abs(y - (h - 1) / 2)];
    const r = Math.hypot(dx, dy);
    if (r < 3.2) return sun;
    if (r < 4.3) return field;
    const ray = dx < 1 || dy < 1 || Math.abs(dx - dy) < 0.5;
    if (r < 7.2) return ray ? sun : field;
    if (r < 8.4) return field;
    return (dx + dy) % 6 < 1 || Math.abs(dx - dy) % 6 < 1 ? line : field;
  };
  let rects = "";
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w;) {
      const fill = colour(x, y);
      let end = x + 1;
      while (end < w && colour(end, y) === fill) end++;
      if (fill !== field) rects += `<path fill="${fill}" d="M${x} ${y}h${end - x}v1H${x}z"/>`;
      x = end;
    }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="360" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges"><path fill="${field}" d="M0 0h${w}v${h}H0z"/>${rects}</svg>\n`;
}

// --- write -------------------------------------------------------------------------

function write(path, content) {
  const full = join(STATIC, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
}

for (const suit of Object.keys(SUITS)) write(`suits/${suit}.svg`, suitIcon(suit));
write("ui/fosforo.svg", fosforo());
write("ui/bot.svg", bot());
for (const { key, color } of MARKERS) write(`ui/markers/${key}.svg`, marker(key, color));
for (const key of Object.keys(STAT_GLYPHS)) write(`ui/stats/${key}.svg`, medallion(key));
write("ui/arcade-back-red.svg", arcadeBack({ field: "#b8322f", line: "#8c1f26", sun: "#ffc845" }));
write("ui/arcade-back-blue.svg", arcadeBack({ field: "#2456a6", line: "#173a78", sun: "#9fd0ff" }));
for (const [name, back] of Object.entries(SHOP_BACKS)) write(`shop/back-${name}.svg`, back());
write("favicon.svg", appIcon());
write(APP_LOGO.slice(1), appLogo());

const png = (content, size) =>
  sharp(Buffer.from(content), { density: (72 * size) / 100 })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toBuffer();
write("apple-touch-icon.png", await png(appIcon({ square: true }), 180));

// Chrome only gives an installed app a new icon when its address changes, so the name of each
// one has the hash of what is in it, and the manifest follows.
const MANIFEST = "manifest.webmanifest";
let manifest = readFileSync(join(STATIC, MANIFEST), "utf8");
const icons = [];
for (const [kind, drawing] of [
  ["icon", appIcon()],
  ["icon-maskable", appIcon({ square: true, safe: true })],
])
  for (const size of [192, 512]) {
    const image = await png(drawing, size);
    const hash = createHash("sha256").update(image).digest("hex").slice(0, 8);
    const name = `${kind}-${size}.${hash}.png`;
    write(`icons/${name}`, image);
    manifest = manifest.replace(
      new RegExp(`/icons/${kind}-${size}(\\.\\w+)?\\.png`),
      `/icons/${name}`,
    );
    icons.push(name);
  }
for (const old of readdirSync(join(STATIC, "icons")))
  if (!icons.includes(old)) rmSync(join(STATIC, "icons", old));
write(MANIFEST, manifest);

// The app for phones (docs/android.md): its icon at each screen density, whole for Android 8 on,
// which cuts it to the phone's shape, and already cut for the versions before.
const RES = join(STATIC, "../android/app/src/main/res");
for (const [density, scale] of Object.entries({
  mdpi: 1,
  hdpi: 1.5,
  xhdpi: 2,
  xxhdpi: 3,
  xxxhdpi: 4,
})) {
  const folder = join(RES, `mipmap-${density}`);
  mkdirSync(folder, { recursive: true });
  const whole = appIcon({ square: true, safe: true, margin: 25 });
  writeFileSync(join(folder, "ic_launcher_foreground.png"), await png(whole, 108 * scale));
  writeFileSync(join(folder, "ic_launcher.png"), await png(appIcon(), 48 * scale));
}

await sharp(wood(), { raw: { width: WOOD, height: WOOD, channels: 3 } })
  .webp({ quality: 75 })
  .toFile(join(STATIC, "ui/wood-grain.webp"));
await sharp(smoke(), { raw: { ...SMOKE, channels: 4 } })
  .blur(3)
  .webp({ quality: 60, alphaQuality: 70 })
  .toFile(join(STATIC, "ui/smoke.webp"));
console.log(
  "wrote suit icons, fósforo, bot, markers, stat medallions, favicon, logo, app icons, wood and smoke",
);
