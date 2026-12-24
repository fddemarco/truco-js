/**
 * The matchbox Nocturna brings to a game's table: the same one as on the hub, seen small. Truco's
 * is its painted matchbook, cut out; the others, their label on the sleeve, over the striker.
 */
import { LABELS } from "$lib/hub/labels";
import { PAINTED } from "$lib/hub/painted";
import { nameOfGame } from "$lib/games";

const INK = "#1d1512";

/** A game's box in a 78 x 66 place whose corner is at (x, y), at its top or its bottom. */
export function boxArt(game: string, x: number, y: number, side: "top" | "bottom"): string {
  const at = `x="${x}" y="${y}" width="78" height="66" preserveAspectRatio="xMidY${side === "top" ? "Min" : "Max"} meet"`;
  const painted = PAINTED[game];
  const image = `/hub/${game}-small.webp`;
  if (painted?.shape === "book") return `<image href="${image}" ${at}/>`;
  const label = painted
    ? `<image href="${image}" width="300" height="200" preserveAspectRatio="none"/>`
    : (LABELS[game]?.(nameOfGame(game)) ?? "");
  // The label's own drawing starts from svg's defaults, not from the mascot's round lines.
  return `<svg viewBox="-6 -6 312 232" ${at} fill="#000" stroke="none" stroke-linecap="butt" stroke-linejoin="miter" font-family="Ranchers, 'Arial Black', sans-serif">
    <rect x="-3" y="-3" width="306" height="226" rx="6" fill="#7a3a26" stroke="${INK}" stroke-width="6"/>
    <rect width="300" height="200" fill="#f6e7c4"/>${label}
    <path d="M0 200H300" stroke="${INK}" stroke-width="5"/>
  </svg>`;
}
