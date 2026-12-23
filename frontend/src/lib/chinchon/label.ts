import {
  at,
  BLUE,
  circle,
  frame,
  gag,
  INK,
  oval,
  PAPER,
  path,
  plate,
  RED,
  stroke,
  word,
  YELLOW,
} from "$lib/hub/press";

/** Chinchón: whoever has little left in hand cuts. */
export default function chinchon(name: string): string {
  const blade = (side: 1 | -1) =>
    at(
      `scale(1 ${side})`,
      path("M0 -7L108 -15C114 -15 114 -8 108 -6L4 6Z", PAPER),
      stroke("M0 0L-24 13", 9),
      oval(-44, 25, 23, 14, YELLOW),
      oval(-44, 25, 12, 6, RED, 2.5),
    );
  return [
    plate(RED),
    frame(PAPER, 8, 2.5),
    at(
      "translate(214 74) rotate(9)",
      path("M-52 -46H50V-4L-52 2Z", PAPER),
      path("M-52 10L50 4V48H-52Z", PAPER),
      path("M-14 -36H16C16 -18 10 -10 1 -10C-8 -10 -14 -18 -14 -36Z", BLUE),
      path("M-10 40L-3 18H5L12 40Z", BLUE),
    ),
    at(
      "translate(110 82) rotate(4)",
      gag("rotate(-9deg)", `${blade(1)}`),
      gag("rotate(9deg)", `${blade(-1)}`),
      circle(4, 0, 5, YELLOW, 2.5),
    ),
    word(name, 150, 180, 62, { fill: YELLOW, under: INK }),
  ].join("");
}
