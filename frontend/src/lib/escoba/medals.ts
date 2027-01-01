/** What is drawn on each of escoba's medals ($lib/achievements/medal). */
import { card, CUP, digits, fill, RED, star } from "../achievements/glyph.ts";

/** A broom. */
const broom = (x: number, y: number, s: number, angle = 35) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})"><rect x="-1.6" y="-21" width="3.2" height="25" rx="1.6"/><path d="M-6 4 h12 l4 15 h-20 z"/></g>`;
const coin = (x: number, y: number, r: number) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#f2b632" stroke="#96600a" stroke-width="1"/>`;

export const GLYPHS = {
  ganador: CUP,
  barrendero: fill(broom(32, 32, 1.05)),
  siete_de_oro:
    `<g transform="translate(32 32) scale(1.45) translate(-32 -32)">` +
    card(32, 32, 0, digits("7", 32, 33, 11, "#96600a") + coin(32, 39, 3)) +
    `</g>`,
  cuatro_escobas: fill(
    broom(20, 33, 0.72, 12) +
      broom(28, 31, 0.72, 4) +
      broom(36, 31, 0.72, -4) +
      broom(44, 33, 0.72, -12),
  ),
  la_cuenta_entera:
    card(21, 33, -18) +
    card(43, 33, 18) +
    card(28, 30, -6) +
    card(36, 30, 6) +
    star(32, 31, 0.9, RED),
  cartas: card(24, 33, -14) + card(40, 33, 14) + card(32, 30, 0),
};
