/** The medals: a disc of the level's material with the achievement's drawing on it. Plain Node
 * draws them too, for Google Play (scripts/play-achievements.ts). */
import type { Material } from "./levels.ts";

/** What the drawings are made of. */
export const INK = "#fff7d6";

/** Light, middle and dark of the rim, then the disc's middle and edge. */
const COLOURS: Record<Material | "hazana" | "none", [string, string, string, string, string]> = {
  madera: ["#d9a066", "#8a5a2b", "#4a2c10", "#6b4220", "#3a210d"],
  piedra: ["#d5d9df", "#8b9099", "#4b5058", "#646a73", "#363a41"],
  bronce: ["#f2b27a", "#b8692e", "#6b3510", "#94501f", "#4f270c"],
  plata: ["#ffffff", "#bcc6d2", "#6d7885", "#7f8d9d", "#465260"],
  oro: ["#fff0a8", "#f2b632", "#96600a", "#b67a10", "#6b4205"],
  diamante: ["#ffffff", "#8fe3ff", "#2b7fb8", "#2f8fc4", "#124a75"],
  hazana: ["#ffd9a0", "#e2513a", "#7a1420", "#a32430", "#4d0c1a"],
  none: ["#6f675f", "#544d47", "#332e2a", "#3b3632", "#272320"],
};

/** The medal of a level; `none` is one not won yet, and null a hazaña's. */
export function medal(material: Material | null | "none", glyph: string, size = 64): string {
  const [light, middle, dark, disc, edge] = COLOURS[material ?? "hazana"];
  const ink = material === "none" ? ` opacity="0.45"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64"><defs><linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="0.5" stop-color="${middle}"/><stop offset="1" stop-color="${dark}"/></linearGradient><radialGradient id="d" cx="0.4" cy="0.35" r="0.75"><stop offset="0" stop-color="${disc}"/><stop offset="1" stop-color="${edge}"/></radialGradient></defs><circle cx="32" cy="32" r="31" fill="url(#r)"/><circle cx="32" cy="32" r="25.5" fill="url(#d)" stroke="${dark}"/><g${ink}>${glyph}</g></svg>`;
}

export const medalSrc = (material: Material | null | "none", glyph: string): string =>
  `data:image/svg+xml,${encodeURIComponent(medal(material, glyph))}`;
