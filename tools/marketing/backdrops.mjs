/**
 * What is around the filmed phone in the gameplay video, for `video.py`: the backdrop of each
 * caption, the title that lights match by match, and the
 * closing card with its two sentences.
 *
 *     node tools/marketing/backdrops.mjs
 */
import { join } from "node:path";
import { COLORS, dots, draw, letters, WORK } from "./kit.mjs";

const { yellow, red, cream, sky, ink } = COLORS;
const CAPTIONS = [
  ["senas", cream, ink, "Pasale la seña<br>a tu compañero"],
  ["round", sky, ink, "Son ocho señas.<br>Ninguna en voz alta."],
  ["win", yellow, ink, "Juegos de mesa.<br>Las mentiras las ponés vos."],
  ["retruco", red, cream, "Te cantó retruco.<br>¿Tiene algo?"],
];
const captions = CAPTIONS.map(([name, back, front, text]) => ({
  name: `caption-${name}.png`,
  h: 1920,
  css: `body { background: ${back}; color: ${front}; }
    .t { left: 50px; right: 50px; top: 0; height: 348px; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 94px; text-wrap: nowrap; }`,
  html: `${dots(front, 0.13, 42)}<div class="abs t d">${text}</div>`,
}));

const glow = (top, opacity = 1) =>
  `<div class="abs" style="left:-220px;top:${top}px;width:1520px;height:1520px;opacity:${opacity};background:radial-gradient(circle,rgb(255 160 50/.34),transparent 68%)"></div>`;
const title = (top, how) =>
  `<div class="abs" style="left:90px;top:${top}px;width:900px">${letters("IGNITRO", how)}</div>`;
const night = (name, html) => ({ name, h: 1920, look: "night", html });

// Twelve drawings light it, and four more keep the flames moving.
const opening = Array.from({ length: 16 }, (_, k) =>
  night(
    `opening-${String(k).padStart(2, "0")}.png`,
    glow(130, Math.min(1, k / 11)) + title(760, { reach: Math.min(1, k / 11), flicker: k }),
  ),
);
const closing = Array.from({ length: 4 }, (_, k) =>
  night(`closing-${k}.png`, glow(0) + title(640, { flicker: k + 1 })),
);
// Over the closing, one after the other.
const SENTENCES = [
  ["Traemos las cartas.", cream],
  ["Las mentiras las ponés vos.", yellow],
];
const sentences = SENTENCES.map(([text, color], i) => ({
  name: `sentence-${i}.png`,
  h: 150,
  clear: true,
  html: `<div class="abs d" style="left:0;right:0;top:20px;text-align:center;font-size:96px;color:${color}">${text}</div>`,
}));
await draw([...captions, ...opening, ...closing, ...sentences], join(WORK, "video"));
