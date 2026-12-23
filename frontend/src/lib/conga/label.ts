import {
  at,
  circle,
  dot,
  flat,
  gag,
  GREEN,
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

/** Conga: the drums, with the as de oros that plays as comodín on the front one. */
export default function conga(name: string): string {
  const drum = (x: number, s: number, body: string) =>
    at(
      `translate(${x} 0) scale(${s})`,
      path("M-34 40C-48 88 -44 130 -24 176H24C44 130 48 88 34 40Z", body),
      stroke("M-42 84C-20 94 20 94 42 84", 6),
      stroke("M-37 138C-18 147 18 147 37 138", 6),
      stroke("M-31 62V46M0 68V52M31 62V46", 5),
      oval(0, 40, 36, 13, PAPER),
    );
  const sun = Array.from({ length: 8 }, (_, i) =>
    at(`rotate(${i * 45})`, flat("M-4 -13L0 -23L4 -13Z", RED)),
  ).join("");
  return [
    plate(GREEN),
    flat("M0 0H300V20H0ZM0 180H300V200H0Z", YELLOW),
    stroke("M0 20H300M0 180H300", 3),
    gag("translateY(-9px) rotate(5deg)", `${drum(98, 0.92, RED)}`),
    gag(
      "rotate(-4deg)",
      `${drum(52, 1.02, YELLOW)}${at("translate(53 118)", circle(0, 0, 13, PAPER, 2.5), sun, dot(0, 0, 6, RED))}`,
    ),
    word(name, 210, 120, 62, { fill: PAPER, under: INK, turn: -5 }),
  ].join("");
}
