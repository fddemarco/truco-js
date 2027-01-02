/** What is drawn on each of generala's medals ($lib/achievements/medal). */
import { CUP, die, digits, fill, INK, RED, star } from "../achievements/glyph.ts";

/** The leather cup, tipped over. */
const shaker = fill(
  `<g transform="rotate(-35 24 26)"><path d="M14 12 h20 l-2.5 25 h-15 z"/><rect x="12.5" y="9" width="23" height="4.5" rx="1.5"/></g>`,
);

export const GLYPHS = {
  winner: CUP,
  generalas: [
    die(13, 15, 5, 14, -8),
    die(37, 15, 5, 14, 8),
    die(25, 27, 5, 14),
    die(13, 38, 5, 14, 8),
    die(37, 38, 5, 14, -8),
  ].join(""),
  best_score: star(32, 23, 1.5) + digits("250", 32, 51, 13, INK),
  served: shaker + die(37, 32, 6, 15, 18),
  double: die(12, 16, 6, 18, -10) + die(34, 16, 6, 18, 10) + digits("x2", 32, 52, 15, RED),
  crossed_out:
    die(21, 20, 1, 22) +
    `<path d="M15 47 L49 16" stroke="${RED}" stroke-width="4.5" stroke-linecap="round"/>`,
};
