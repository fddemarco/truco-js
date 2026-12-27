// The paper behind the app's pages: vines of fileteado and the four suits, faint on cream.
// Run with `pnpm gen-pattern`; it writes static/ui/pattern.webp, which is committed.
//
// A vine is a spiral that touches the one it grows from, turning the other way, so the whole
// drawing is one plant. It lives on a torus: what goes out by one side comes in by the other, so
// the tile repeats without a seam. The same seed always gives the same drawing.

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "static", "ui", "pattern.webp");
const WIDTH = 1408;
const HEIGHT = 768;
const PAPER = "#f8f5e9";
/** The paint of the vines, and the line around it. */
const PAINT = "#fbf9f0";
const LINE = "#e6dec4";
const SUIT = "#e9e0c6";

/** Mulberry32: a small seeded generator, 0 to 1. */
function generator(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
const random = generator(20261227);
const between = (a, b) => a + (b - a) * random();
const n = (x) => x.toFixed(1);
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const wrap = (d, size) => d - size * Math.round(d / size);
const apart = (a, b) => Math.hypot(wrap(a.x - b.x, WIDTH), wrap(a.y - b.y, HEIGHT));

// --- the plant: circles that touch, each with a spiral inside -------------------------

const TURNS = 1.45;
/** How far from its centre a spiral is after `t` of its way (0 to 1). */
const reach = (vine, t) => vine.r * (1 - 0.8 * t ** 1.1);
const angleAt = (vine, t) => vine.start + vine.way * t * TURNS * 2 * Math.PI;

/** Four places kept free for the suits, well spread. */
const suits = [
  { suit: "espada", x: 190, y: 170, r: 24, tilt: 38 },
  { suit: "copa", x: 900, y: 110, r: 24, tilt: -8 },
  { suit: "oro", x: 540, y: 500, r: 24, tilt: 0 },
  { suit: "basto", x: 1210, y: 560, r: 24, tilt: -32 },
];

const vines = [{ x: 420, y: 230, r: 54, way: 1, start: 0.4, depth: 0 }];
const free = (vine, parent) =>
  suits.every((s) => apart(s, vine) > 1.35 * s.r + vine.r + 4) &&
  vines.every((v) => v === parent || apart(v, vine) > v.r + vine.r + 3);

for (const [r, tries] of [
  [52, 1500],
  [40, 3000],
  [29, 6000],
  [21, 9000],
]) {
  for (let i = 0; i < tries; i++) {
    const parent = vines[Math.floor(random() * vines.length)];
    const size = r * between(0.9, 1.1);
    if (size > parent.r * 1.35) continue;
    // It leaves its parent in the first turn, where the spiral is still wide.
    const t = between(0.06, 0.42);
    const a = angleAt(parent, t);
    const [x, y] = polar(parent.x, parent.y, reach(parent, t) + size, a);
    const vine = { x, y, r: size, way: -parent.way, start: a + Math.PI, depth: parent.depth + 1 };
    if (free(vine, parent)) vines.push(vine);
  }
}

// --- the drawing ----------------------------------------------------------------------

/** A closed shape along a line of points, as wide as `width(t)` on each side. */
function ribbon(points, width) {
  const sides = [[], []];
  points.forEach(([x, y], i) => {
    const [ax, ay] = points[Math.max(0, i - 1)];
    const [bx, by] = points[Math.min(points.length - 1, i + 1)];
    const long = Math.hypot(bx - ax, by - ay) || 1;
    const w = width(i / (points.length - 1)) / long;
    sides[0].push([x - (by - ay) * w, y + (bx - ax) * w]);
    sides[1].push([x + (by - ay) * w, y - (bx - ax) * w]);
  });
  const all = [...sides[0], ...sides[1].reverse()];
  return `M${all.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}Z`;
}

const LEAF_STEPS = 20;
/** The spine of a leaf from a point, that turns by `bend` as it goes. */
function spine([x, y], angle, length, bend) {
  const points = [[x, y]];
  for (let i = 1; i <= LEAF_STEPS; i++) {
    const [px, py] = points[i - 1];
    points.push(polar(px, py, length / LEAF_STEPS, angle + bend * (i / LEAF_STEPS) ** 1.5));
  }
  return points;
}

const path = (points) => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}`;

const leaf = (points, length) =>
  `<path d="${ribbon(points, (t) => 0.2 * length * Math.sin(Math.PI * t ** 0.9))}"/>
<path d="${path(points.slice(1, 15))}" fill="none" stroke-width="0.7"/>`;

/** What is already drawn between the vines: the points of the leaves. */
const taken = [];
/** The leaf, if it has room outside of every other vine and leaf; shorter if that helps. */
function leafWithRoom(vine, from, angle, length, bend) {
  for (const size of [1, 0.85, 0.7, 0.55, 0.42].map((k) => k * length)) {
    const points = spine(from, angle, size, bend);
    const body = points.slice(7).map(([x, y]) => ({ x, y }));
    const clear = body.every(
      (p) =>
        vines.every((v) => v === vine || apart(v, p) > 1.1 * v.r + 0.08 * size) &&
        suits.every((s) => apart(s, p) > 1.35 * s.r + 0.2 * size) &&
        taken.every((q) => apart(q, p) > 0.22 * size + 2),
    );
    if (!clear) continue;
    taken.push(...body);
    return leaf(points, size);
  }
  return "";
}

/** A vine is widest a little after it is born, and ends in a drop. */
const girth = (vine, t) => 0.1 * vine.r * Math.sin(Math.PI * Math.min(1, 0.02 + t) ** 0.7) + 0.9;

function draw(vine) {
  const { x, y, r, way } = vine;
  const steps = 60;
  const along = (t, inwards = 0) => polar(x, y, reach(vine, t) - inwards, angleAt(vine, t));
  const points = Array.from({ length: steps + 1 }, (_, i) => along(i / steps));
  // A second line inside the paint, as a filetero shades one side of the stroke.
  const shade = points.slice(4, 46).map((_, i) => {
    const t = (i + 4) / steps;
    return along(t, 0.4 * girth(vine, t));
  });
  // Leaves that peel off the curve and open outwards, the way it runs.
  const outside = [0.04, 0.17, 0.3, 0.43, 0.56].map((t, i) =>
    leafWithRoom(vine, along(t), angleAt(vine, t) + way * 1.4, r * (1.25 - 0.12 * i), -way * 1.7),
  );
  // And two inside, that fill the eye of the spiral.
  const inside = [0.1, 0.3].map((t) => {
    const length = r * (0.6 - 0.5 * t);
    const points = spine(along(t), angleAt(vine, t) + way * 2.25, length, way * 0.9);
    return leaf(points, length);
  });
  const [ex, ey] = points.at(-1);
  return `${outside.join("")}${inside.join("")}
<path d="${ribbon(points, (t) => girth(vine, t))}"/><path d="${path(shade)}" fill="none" stroke-width="0.7"/>
<circle cx="${n(ex)}" cy="${n(ey)}" r="${n(0.11 * r + 0.8)}"/>`;
}

/** The suits, in one colour and about 100 units tall. */
const SUITS = {
  espada: `<path d="M0-52 7-40V18H-7V-40Z"/><path d="M-26 18H26V26H-26Z"/><path d="M-4 26H4V42H-4Z"/><circle cy="47" r="6"/>`,
  copa: `<path d="M-30-40H30C30-8 16 8 5 11V34L24 42V48H-24V42L-5 34V11C-16 8-30-8-30-40Z"/>`,
  oro: `<path fill-rule="evenodd" d="M0-38A38 38 0 1 1 0 38 38 38 0 1 1 0-38ZM0-30A30 30 0 1 0 0 30 30 30 0 1 0 0-30Z"/><path d="M0-23 6-8 21-9 10 2 14 17 0 9-14 17-10 2-21-9-6-8Z"/>`,
  basto: `<path d="M-8 49C-11 22-17-8-15-34-14-50 14-52 15-36 17-8 11 22 8 49 4 52-4 52-8 49Z"/><path d="M14-24C24-36 36-32 38-26 32-18 22-16 14-24ZM-13 6C-24-2-34 4-35 10-28 16-19 14-13 6Z"/>`,
};
const symbol = ({ suit, x, y, r, tilt }) =>
  `<g transform="translate(${x} ${y}) rotate(${tilt}) scale(${n(r / 40)}5)">${SUITS[suit]}</g>`;

/** The same drawing in the nine tiles around, of which one is kept. */
const everywhere = (id) =>
  [-1, 0, 1]
    .flatMap((i) => [-1, 0, 1].map((j) => [i * WIDTH, j * HEIGHT]))
    .map(([x, y]) => `<use href="#${id}" x="${x}" y="${y}"/>`)
    .join("");

// The youngest first, so that a vine covers the joints of those that grow from it.
const plant = [...vines]
  .sort((a, b) => b.depth - a.depth)
  .map(draw)
  .join("\n");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
<defs>
<g id="plant" fill="${PAINT}" stroke="${LINE}" stroke-width="1.1" stroke-linejoin="round">${plant}</g>
<g id="suits" fill="${SUIT}">${suits.map(symbol).join("")}</g>
</defs>
<rect width="100%" height="100%" fill="${PAPER}"/>
${everywhere("plant")}${everywhere("suits")}
</svg>`;

await sharp(Buffer.from(svg)).removeAlpha().webp({ quality: 80 }).toFile(OUT);
console.log(`wrote ui/pattern.webp: ${vines.length} vines`);
