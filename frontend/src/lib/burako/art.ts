/** A burako tile as SVG (30×40): its number over the mark of its colour, or the comodín's face. */
import type { COLORS } from "./types";

type Color = (typeof COLORS)[number];

const INKS: Record<Color, string> = {
  negro: "#211d1a",
  azul: "#1c56a8",
  rojo: "#c22a1c",
  amarillo: "#a86a00",
};
/** A shape per colour under the number, for whoever can't tell the colours apart. */
const MARKS: Record<Color, string> = {
  negro: '<circle cx="15" cy="32" r="3"/>',
  azul: '<path d="M15 28.2l3.8 3.8-3.8 3.8-3.8-3.8z"/>',
  rojo: '<path d="M15 28.4l3.8 6.4h-7.6z"/>',
  amarillo: '<path d="M11.9 28.9h6.2v6.2h-6.2z"/>',
};

const FACE =
  '<path d="M7 17C5 9 8 7 11 11 12 4 18 4 19 11 22 7 25 9 23 17Z" fill="#c22a1c" stroke="#211d1a" stroke-width=".9" stroke-linejoin="round"/>' +
  '<path d="M11 11C12 4 18 4 19 11L18 17H12Z" fill="#1c56a8" stroke="#211d1a" stroke-width=".9" stroke-linejoin="round"/>' +
  '<g fill="#f3b229" stroke="#211d1a" stroke-width=".7"><circle cx="7.3" cy="9.2" r="1.6"/><circle cx="15" cy="6" r="1.7"/><circle cx="22.7" cy="9.2" r="1.6"/></g>' +
  '<circle cx="15" cy="23.5" r="8" fill="#fbd9a8" stroke="#211d1a" stroke-width=".9"/>' +
  '<path d="M7.2 19.4Q15 14.6 22.8 19.4" fill="none" stroke="#211d1a" stroke-width="1.6" stroke-linecap="round"/>' +
  '<g fill="#211d1a"><circle cx="12" cy="22.6" r="1.1"/><circle cx="18" cy="22.6" r="1.1"/></g>' +
  '<path d="M10.8 26Q15 30.6 19.2 26" fill="none" stroke="#c22a1c" stroke-width="1.6" stroke-linecap="round"/>';

/** What is inside the `<svg viewBox="0 0 30 40">`. No tile: its back. */
export function tileArt(tile: { number: number; suit: string } | null): string {
  const body = (side: string, face: string) =>
    `<rect width="30" height="40" rx="4.5" fill="${side}"/><rect x=".6" y=".5" width="28.8" height="37" rx="4" fill="${face}"/>`;
  if (!tile) return body("#7a4a24", "#c58a4e");
  if (tile.number === 0) return body("#a68a5b", "#fff3cf") + FACE;
  const color = tile.suit as Color;
  const size = tile.number > 9 ? 18 : 21;
  return (
    body("#a68a5b", "#fbf5e4") +
    `<g fill="${INKS[color]}"><text x="15" y="${tile.number > 9 ? 23 : 24}" font-family="system-ui, Arial, sans-serif" font-weight="800" font-size="${size}" letter-spacing="-.8" text-anchor="middle">${tile.number}</text>${MARKS[color]}</g>`
  );
}
