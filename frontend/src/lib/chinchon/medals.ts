/** What is drawn on each of chinchón's medals ($lib/achievements/medal). */
import { card, CUP, DARK, digits, fill, INK, line, RED } from "../achievements/glyph.ts";

/** Seven cards in a fan. */
const fan = Array.from({ length: 7 }, (_, i) => {
  const angle = (i - 3) * 15;
  return `<g transform="rotate(${angle} 32 50)">${card(32, 27, 0)}</g>`;
}).join("");

export const GLYPHS = {
  ganador: CUP,
  // A pair of scissors.
  cortador:
    line(`<path d="M22 16 l17 25"/><path d="M42 16 l-17 25"/>`, 4) +
    line(`<circle cx="22.5" cy="45.5" r="5"/><circle cx="41.5" cy="45.5" r="5"/>`, 3.5),
  menos_diez: digits("-10", 31, 41, 25, INK),
  chinchon: fan + digits("7", 32, 27, 13, RED),
  // Back up, all the way round.
  reenganche:
    line(`<path d="M46 32 a14 14 0 1 1 -5 -10.7"/>`, 4.5) +
    fill(`<path d="M46 12 v12 h-12 z"/>`) +
    `<circle cx="32" cy="32" r="4" fill="${INK}" stroke="${DARK}" stroke-width="1"/>`,
};
