/**
 * What the labels of the hub's matchboxes are drawn with: a drawing per game (`lib/<id>/label.ts`),
 * on a 300×200 plate, with the few inks and the slightly shifted colours of cheap old printing.
 * They are SVG strings, drawn inline by Matchbox.svelte so that the name takes the page's font and
 * one part of each drawing (`gag`) can move when the box is pointed at.
 */
export const RED = "#cf3a22";
export const YELLOW = "#f3b229";
export const BLUE = "#1f4b99";
export const GREEN = "#1b7a55";
export const SKY = "#7fc0c7";
export const PINK = "#f09a9c";
export const INK = "#1d1512";
export const PAPER = "#f6e7c4";

/** How far the colours land from their outline: the plates never quite matched. */
const SHIFT = "translate(2.2 1.8)";

type Attrs = Record<string, string | number>;
const attrs = (a: Attrs): string =>
  Object.entries(a)
    .map(([k, v]) => ` ${k}="${v}"`)
    .join("");

/** A shape printed twice: its colour, a little off, then its outline. */
export function shape(tag: string, a: Attrs, fill: string, line = 3): string {
  const at = attrs(a);
  return `<${tag}${at} fill="${fill}" transform="${SHIFT}"/><${tag}${at} fill="none" stroke="${INK}" stroke-width="${line}" stroke-linejoin="round" stroke-linecap="round"/>`;
}
export const path = (d: string, fill: string, line?: number) => shape("path", { d }, fill, line);
export const circle = (cx: number, cy: number, r: number, fill: string, line?: number) =>
  shape("circle", { cx, cy, r }, fill, line);
export const oval = (cx: number, cy: number, rx: number, ry: number, fill: string, line?: number) =>
  shape("ellipse", { cx, cy, rx, ry }, fill, line);
export const rect = (
  x: number,
  y: number,
  width: number,
  height: number,
  rx: number,
  fill: string,
  line?: number,
) => shape("rect", { x, y, width, height, rx }, fill, line);
/** One ink and no outline. */
export const flat = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
export const dot = (cx: number, cy: number, r: number, fill = INK) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
export const stroke = (d: string, width = 3, color = INK) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const at = (transform: string, ...inner: string[]) =>
  `<g transform="${transform}">${inner.join("")}</g>`;
/** How a part moves when the box is pointed at: a CSS transform, and where from (its middle). */
export interface Move {
  to: string;
  origin?: string;
  box?: "view-box";
}
/** The part that moves when the box is pointed at (Matchbox.svelte). */
export function gag(move: string | Move, ...inner: string[]): string {
  const { to, origin, box } = typeof move === "string" ? { to: move } : (move as Move);
  const from = (origin ? `;transform-origin:${origin}` : "") + (box ? `;transform-box:${box}` : "");
  return `<g class="gag" style="--move:${to}${from}">${inner.join("")}</g>`;
}
export const plate = (color: string) => `<rect width="300" height="200" fill="${color}"/>`;
export const frame = (color: string, inset = 8, width = 3) =>
  `<rect x="${inset}" y="${inset}" width="${300 - inset * 2}" height="${200 - inset * 2}" rx="3" fill="none" stroke="${color}" stroke-width="${width}"/>`;

/** Rays from a point to past the edges. */
export function rays(cx: number, cy: number, n: number, color: string): string {
  const step = (Math.PI * 2) / n;
  const p = (a: number) =>
    `${(cx + Math.cos(a) * 420).toFixed(1)} ${(cy + Math.sin(a) * 420).toFixed(1)}`;
  return Array.from({ length: n }, (_, i) =>
    flat(`M${cx} ${cy}L${p(i * step)}L${p((i + 0.5) * step)}Z`, color),
  ).join("");
}

export interface Lettering {
  fill: string;
  /** The ink of the copy printed under it, down and to the right. */
  under?: string;
  anchor?: "start" | "middle" | "end";
  turn?: number;
  /** The ink around the letters. */
  line?: string;
}

/** The game's name, or a line of it, in the sign painters' face, inked around so that it stands
 * out from any plate. */
export function word(text: string, x: number, y: number, size: number, o: Lettering): string {
  const { fill, under, anchor = "middle", turn, line: around = INK } = o;
  const line = (dx: number, color: string) =>
    `<text x="${x + dx}" y="${y + dx}" font-size="${size}" text-anchor="${anchor}" fill="${color}" stroke="${around}" stroke-width="${(size * 0.13).toFixed(1)}" stroke-linejoin="round" paint-order="stroke">${text}</text>`;
  const both = (under ? line(size * 0.055, under) : "") + line(0, fill);
  return turn ? `<g transform="rotate(${turn} ${x} ${y})">${both}</g>` : both;
}

export const card = (x: number, y: number, turn: number, fill: string, inner = "") =>
  at(
    `translate(${x} ${y}) rotate(${turn})`,
    rect(-19, -29, 38, 58, 4, PAPER),
    `<rect x="-14" y="-24" width="28" height="48" rx="2" fill="${fill}"/>`,
    inner,
  );
