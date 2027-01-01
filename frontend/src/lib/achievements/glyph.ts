/** What the games' medals are drawn with (`lib/<game>/medals.ts`): 64 × 64 inside a disc of radius 25
 * in the middle. Plain Node reads it (scripts/play-achievements.ts). */
import { INK } from "./medal.ts";

export { INK };

export const DARK = "#2b1507";
export const HOLE = "#00000088";
export const RED = "#f0563e";

export const fill = (body: string) => `<g fill="${INK}">${body}</g>`;
export const line = (body: string, width = 3) =>
  `<g fill="none" stroke="${INK}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
export const card = (x: number, y: number, angle: number, inner = "") =>
  `<g transform="rotate(${angle} ${x} ${y + 12})"><rect x="${x - 8}" y="${y - 12}" width="16" height="24" rx="2.5" fill="${INK}" stroke="${DARK}" stroke-width="1.2"/>${inner}</g>`;
export const digits = (text: string, x: number, y: number, size: number, colour: string) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="bold" font-size="${size}" fill="${colour}">${text}</text>`;

/** A cup, for what is won. */
export const CUP =
  fill(
    `<path d="M22 17 h20 v9 a10 10 0 0 1 -20 0 z"/><rect x="30" y="35" width="4" height="7"/><rect x="24" y="42" width="16" height="4.5" rx="1.5"/>`,
  ) + line(`<path d="M22 20 h-5 a7 7 0 0 0 7 9"/><path d="M42 20 h5 a7 7 0 0 1 -7 9"/>`, 2.5);
/** A star. */
export const star = (x: number, y: number, s: number, colour = INK) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -10 l3 6.5 7 .9 -5.1 4.8 1.3 7 -6.2 -3.4 -6.2 3.4 1.3 -7 -5.1 -4.8 7 -.9 z" fill="${colour}"/>`;
/** A die with its pips. */
export const die = (x: number, y: number, n: number, size = 16, angle = 0) => {
  const at = { a: size * 0.25, b: size * 0.5, c: size * 0.75 };
  const places: Record<number, [number, number][]> = {
    1: [[at.b, at.b]],
    5: [
      [at.a, at.a],
      [at.c, at.a],
      [at.b, at.b],
      [at.a, at.c],
      [at.c, at.c],
    ],
    6: [at.a, at.b, at.c].flatMap((v): [number, number][] => [
      [at.a, v],
      [at.c, v],
    ]),
  };
  const pips = places[n]
    .map(([px, py]) => `<circle cx="${px}" cy="${py}" r="${size * 0.1}"/>`)
    .join("");
  return `<g transform="translate(${x} ${y}) rotate(${angle} ${size / 2} ${size / 2})"><rect width="${size}" height="${size}" rx="${size * 0.2}" fill="${INK}" stroke="${DARK}" stroke-width="1"/><g fill="${DARK}">${pips}</g></g>`;
};
