import {
  at,
  BLUE,
  circle,
  flat,
  gag,
  INK,
  PAPER,
  path,
  plate,
  rect,
  RED,
  stroke,
  word,
  YELLOW,
} from "$lib/hub/press";

/** Escoba de 15: the broom takes the coins with it. */
export default function escoba(name: string): string {
  const [first, rest] = [name.split(" ")[0], name.split(" ").slice(1).join(" ")];
  const coin = (x: number, y: number, r: number) =>
    circle(x, y, r, YELLOW) + `<circle cx="${x}" cy="${y}" r="${r * 0.5}" fill="${RED}"/>`;
  return [
    plate(BLUE),
    flat("M0 164H300V200H0Z", PAPER),
    stroke("M0 164H300", 3),
    coin(38, 158, 15),
    coin(66, 172, 13),
    coin(20, 178, 11),
    gag(
      "translateX(-10px) rotate(9deg)",
      at(
        "translate(92 160) rotate(24)",
        rect(-5, -170, 10, 118, 4, RED),
        path("M-17 -56H17L36 16C16 8 -16 8 -36 16Z", YELLOW),
        rect(-19, -62, 38, 15, 4, RED),
        stroke("M-12 -40L-20 8M0 -40V6M12 -40L20 8", 2.5),
      ),
    ),
    word(first, 218, 76, 52, { fill: PAPER, under: INK }),
    word(rest, 218, 134, 56, { fill: YELLOW, under: INK }),
  ].join("");
}
