import {
  circle,
  dot,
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

/** Casita robada: the house has been stolen, and runs. */
export default function casita(name: string): string {
  const [first, ...rest] = name.split(" ");
  return [
    plate(YELLOW),
    flat("M0 172H300V200H0Z", RED),
    stroke("M0 172H300", 3),
    stroke("M8 78H40M2 100H34M10 122H38", 5),
    gag(
      "translate(9px, -7px) rotate(5deg)",
      stroke("M84 140L70 158L52 156M118 140L136 154L132 172", 8),
      path("M44 164C44 154 54 152 58 156L54 168Z", INK),
      path("M126 166H146C152 168 152 176 146 176H126Z", INK),
      rect(120, 28, 15, 30, 1, RED),
      rect(62, 74, 80, 68, 2, PAPER),
      path("M46 82L102 34L158 82Z", RED),
      circle(86, 98, 7, "#fff", 2.5),
      circle(116, 98, 7, "#fff", 2.5),
      dot(89, 98, 3.5),
      dot(119, 98, 3.5),
      path("M80 116H124C122 132 82 132 80 116Z", INK),
    ),
    word(first, 227, 84, 45, { fill: PAPER, under: INK }),
    word(rest.join(" "), 227, 134, 45, { fill: PAPER, under: INK }),
  ].join("");
}
