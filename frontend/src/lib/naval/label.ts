import {
  BLUE,
  circle,
  dot,
  gag,
  INK,
  PAPER,
  path,
  plate,
  rays,
  rect,
  RED,
  SKY,
  stroke,
  word,
  YELLOW,
} from "$lib/hub/press";

/** Batalla naval: the battleship against the sun. */
export default function naval(name: string): string {
  const [first, ...rest] = name.split(" ");
  const waves = (y: number, x: number) =>
    `M${x} ${y}` + Array.from({ length: 9 }, () => "q10 -12 20 0t20 0").join("");
  return [
    plate(PAPER),
    rays(196, 118, 18, YELLOW),
    circle(196, 118, 46, RED),
    gag(
      "translate(-6px, 4px) rotate(-4deg)",
      path("M88 118H280L262 156H112Z", INK),
      rect(150, 96, 74, 22, 2, BLUE),
      rect(166, 74, 40, 22, 2, PAPER),
      rect(178, 46, 14, 28, 1, RED),
      path("M124 118V106H146V118Z", BLUE),
      stroke("M126 108L100 96M134 106L110 92", 5),
      path("M232 118V106H254V118Z", BLUE),
      stroke("M250 107L274 95", 5),
      dot(140, 134, 4, PAPER),
      dot(166, 134, 4, PAPER),
      dot(192, 134, 4, PAPER),
      dot(218, 134, 4, PAPER),
    ),
    path(waves(152, -10) + "V210H-10Z", SKY),
    path(waves(176, -26) + "H340V210H-26Z", BLUE),
    word(first, 14, 46, 42, { fill: PAPER, line: BLUE, anchor: "start" }),
    word(rest.join(" "), 14, 84, 42, { fill: PAPER, line: BLUE, anchor: "start" }),
  ].join("");
}
