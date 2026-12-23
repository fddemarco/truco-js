import {
  circle,
  flat,
  gag,
  GREEN,
  INK,
  PAPER,
  plate,
  RED,
  rect,
  word,
  YELLOW,
  dot,
} from "$lib/hub/press";

/** Backgammon: a checker leaping over the board's points. */
export default function backgammon(name: string): string {
  const points = (y: number, tip: number) =>
    Array.from({ length: 8 }, (_, i) =>
      flat(
        `M${14 + i * 34} ${y}H${48 + i * 34}L${31 + i * 34} ${tip}Z`,
        (i + (y > 100 ? 1 : 0)) % 2 ? PAPER : RED,
      ),
    ).join("");
  const checker = (x: number, y: number, fill: string) =>
    circle(x, y, 17, fill) + circle(x, y, 9, fill, 2);
  return [
    plate(GREEN),
    points(0, 74),
    points(200, 118),
    checker(65, 182, PAPER),
    checker(65, 148, PAPER),
    checker(201, 182, INK),
    checker(235, 182, PAPER),
    checker(235, 148, PAPER),
    gag(
      "translate(-34px, 12px) rotate(-14deg)",
      rect(120, 134, 44, 44, 8, YELLOW),
      dot(131, 145, 4.5),
      dot(153, 145, 4.5),
      dot(142, 156, 4.5),
      dot(131, 167, 4.5),
      dot(153, 167, 4.5),
    ),
    word(name, 150, 112, 41, { fill: YELLOW, under: INK, turn: -4 }),
  ].join("");
}
