/**
 * What the pets' drawings share, in the mascots' box (drawing.ts): 300 x 200, feet on y = 180,
 * facing right. A drawing says what it is with classes, and mascots.css moves them by the mood:
 * `open`, `shut` and `joy` are the eyes awake, asleep and happy; `hop` jumps when it is happy,
 * `face`, `snout`, `ears` and `tilts` look around, `breath` breathes asleep, `waddle` rocks as it walks and `zzz` shows it sleeps.
 */
export const INK = "#1d120b";

export const shadow = (cx: number, rx: number) =>
  `<ellipse class="shadow" cx="${cx}" cy="181" rx="${rx}" ry="6.500" fill="rgb(0 0 0/.34)"/>`;
export const shape = (d: string, fill: string, more = 'class="edge"') =>
  `<path d="${d}" fill="${fill}" ${more}/>`;
export const fine = (d: string, fill: string) => shape(d, fill, 'class="fine"');
export const line = (d: string, colour: string, width: number) =>
  `<path d="${d}" stroke="${colour}" stroke-width="${width}"/>`;
/** A line with the ink's outline. */
export const rod = (d: string, colour: string, width: number, ink = INK) =>
  line(d, ink, width + 7) + line(d, colour, width);

/** Two eyes, `apart` from the middle: dots with a light, or `white` with a pupil that looks. */
export function eyes(
  { x, y }: { x: number; y: number },
  apart: number,
  r: number,
  { white, lids = INK }: { white?: string; lids?: string } = {},
): string {
  const at = [x - apart, x + apart];
  const pupil = white ? r * 0.55 : r;
  const each = (draw: (cx: number) => string) => at.map(draw).join("");
  return `<g class="open"><g class="eye" style="transform-origin:0 ${y}px">
    ${white ? each((cx) => `<circle cx="${cx}" cy="${y}" r="${r}" fill="${white}" class="fine"/>`) : ""}
    <g class="dart"><g class="look">${each((cx) => `<circle cx="${cx}" cy="${y}" r="${pupil}" fill="${INK}"/><circle cx="${cx + pupil * 0.35}" cy="${y - pupil * 0.4}" r="${pupil * 0.36}" fill="#fff"/>`)}</g></g></g></g>
  <g class="shut">${line(at.map((cx) => `M${cx - r * 0.8} ${y}q${r * 0.8} ${r * 0.7} ${r * 1.6} 0`).join(""), lids, 3.6)}</g>
  <g class="joy">${line(at.map((cx) => `M${cx - r * 0.8} ${y + 2}q${r * 0.8} ${-r} ${r * 1.6} 0`).join(""), lids, 4)}</g>`;
}
export const cheeks = (x: number, y: number, apart: number, colour = "#ee7f7f") =>
  [-1, 1]
    .map(
      (s) =>
        `<ellipse cx="${x + s * apart}" cy="${y}" rx="7.500" ry="4.500" fill="${colour}" opacity=".6"/>`,
    )
    .join("");
/** It sleeps, over a point. */
export const zzz = (x: number, y: number, colour = INK) =>
  `<g transform="translate(${x - 228} ${y - 112})"><g class="zzz">${[0, 1, 2].map((i) => `<path style="--i:${i}" d="M0 0h11l-11 13h11" stroke="${colour}" stroke-width="2.800"/>`).join("")}</g></g>`;

/** A leg that swings from its hip as it walks. */
export const leg = (x: number, y: number, beat: 0 | 1, drawing: string) =>
  `<g class="leg beat-${beat}" style="transform-origin:${x}px ${y}px">${drawing}</g>`;
export const paw = (fill: string, ink = INK) =>
  `<path d="M-13 9C-16-4-11-11 0-11S16-4 13 9Q0 15-13 9Z" fill="${fill}" stroke="${ink}" stroke-width="3"/><path d="M-4 9V2M4 9V2" stroke="${ink}" stroke-width="2.400"/>`;
/**
 * The head turns without another drawing: what is nearer moves further, and what is behind the
 * other way. Each pet's css says how far each part goes (`--by`, mascots.css).
 */
export const face = (drawing: string) => `<g class="face">${drawing}</g>`;
export const snout = (drawing: string) => `<g class="snout">${drawing}</g>`;
export const ears = (drawing: string) => `<g class="ears">${drawing}</g>`;
/** What leans as it looks around: from its neck. */
export const tilts = (x: number, y: number, drawing: string) =>
  `<g class="tilts" style="transform-origin:${x}px ${y}px">${drawing}</g>`;
/** A pose, by its name. */
export const pose = (name: "sit" | "walk", drawing: string) =>
  `<g class="pose ${name} kit">${drawing}</g>`;
