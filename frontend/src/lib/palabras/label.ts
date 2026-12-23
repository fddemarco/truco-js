import {
  at,
  BLUE,
  dot,
  gag,
  GREEN,
  INK,
  PAPER,
  plate,
  rect,
  RED,
  stroke,
  YELLOW,
} from "$lib/hub/press";

/** The word game: an enamelled sign with a letter coming off its nail. */
export default function palabras(name: string): string {
  const letters = [...name.toUpperCase()];
  const w = 252 / letters.length;
  const tile = (c: string) =>
    rect(-w / 2 + 2, 0, w - 4, 46, 4, PAPER) +
    `<text x="0" y="37" font-size="40" text-anchor="middle" fill="${INK}">${c}</text>` +
    dot(0, 5, 2.2, RED);
  const last = letters.length - 2;
  return [
    plate(GREEN),
    stroke("M52 0V52M248 0V52", 4),
    rect(10, 46, 280, 104, 10, BLUE, 4),
    `<rect x="18" y="54" width="264" height="88" rx="6" fill="none" stroke="${YELLOW}" stroke-width="3"/>`,
    ...letters.map((c, i) => {
      const x = 24 + w * (i + 0.5);
      return i === last
        ? at(
            `translate(${x} 76) rotate(17)`,
            gag({ to: "rotate(22deg)", origin: "50% 10%" }, tile(c)),
          )
        : at(`translate(${x} 74)`, tile(c));
    }),
    stroke("M30 176H120M136 176H206M222 176H270", 8, YELLOW),
  ].join("");
}
