import {
  at,
  BLUE,
  circle,
  dot,
  flat,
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

/** ¿Dónde está la bolita?: the cups know, and won't say. */
export default function bolita(name: string): string {
  const words = name.split(" ");
  const cup = (x: number, look: number) =>
    at(
      `translate(${x} 0)`,
      path("M-25 104H25L36 170C20 178 -20 178 -36 170Z", BLUE),
      stroke("M-33 158C-16 165 16 165 33 158", 4, PAPER),
      oval(-10, 128, 8, 9, "#fff", 2.5),
      oval(10, 128, 8, 9, "#fff", 2.5),
      dot(-10 + look, 129, 4),
      dot(10 + look, 129, 4),
    );
  return [
    plate(YELLOW),
    flat("M0 156H300V200H0Z", RED),
    stroke("M0 156H300", 3),
    circle(150, 164, 11, PAPER),
    cup(58, 4),
    cup(242, -4),
    gag("translateY(-15px) rotate(8deg)", cup(150, 0), stroke("M140 146H160", 3.5, PAPER)),
    word(words.slice(0, 2).join(" "), 150, 48, 46, { fill: PAPER, under: INK }),
    word(words.slice(2).join(" "), 150, 91, 46, { fill: PAPER, under: INK }),
  ].join("");
}
