/** What is drawn on each of bolita's medals ($lib/achievements/medal). */
import { DARK, digits, fill, INK, RED, star } from "../achievements/glyph.ts";

const cup = (x: number, y: number, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-7 -12 h14 l4 24 h-22 z" fill="${INK}" stroke="${DARK}" stroke-width="1.2"/><path d="M-10 7 h20" stroke="${DARK}" stroke-width="1.5"/></g>`;
const ball = (x: number, y: number, r = 4) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${RED}" stroke="${DARK}" stroke-width="1"/>`;
const eye = (y: number) =>
  fill(`<path d="M12 ${y} q20 -19 40 0 q-20 19 -40 0 z"/>`) +
  `<circle cx="32" cy="${y}" r="7" fill="${DARK}"/>` +
  ball(32, y, 3.5);

export const GLYPHS = {
  encontradas: cup(32, 27, 1.15) + ball(32, 46, 5),
  racha: eye(28) + digits("x3", 32, 51, 13, INK),
  partidas: cup(18, 33, 0.85) + cup(46, 33, 0.85) + cup(32, 33, 0.95),
  siete_vasos:
    [14, 20, 26, 38, 44, 50].map((x) => cup(x, 35, 0.6)).join("") +
    cup(32, 35, 0.8) +
    fill(`<path d="M35 9 l-9 9 h6 l-3 7 9 -9 h-6 z"/>`),
  ojo_de_lince: eye(35) + star(32, 17, 0.8),
};
