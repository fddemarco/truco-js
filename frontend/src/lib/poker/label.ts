import {
  dot,
  flat,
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

/** Póker: the as de picas, with a poker face. */
export default function poker(name: string): string {
  const chip = (x: number, y: number, color: string) =>
    path(
      `M${x - 27} ${y}V${y + 9}C${x - 27} ${y + 23} ${x + 27} ${y + 23} ${x + 27} ${y + 9}V${y}Z`,
      color,
      2.5,
    ) + oval(x, y, 27, 10, color, 2.5);
  return [
    plate(INK),
    frame(RED, 8, 4),
    `<path d="M86 22C108 62 158 78 154 118C151 146 116 150 98 132L112 172H60L74 132C56 150 21 146 18 118C14 78 64 62 86 22Z" fill="${PAPER}"/>`,
    dot(66, 98, 5),
    dot(106, 98, 5),
    stroke("M70 126H102", 5),
    gag(
      "translateY(17px) rotate(-5deg)",
      flat("M38 84H134V90C132 114 100 114 94 94C90 88 82 88 78 94C72 114 40 114 38 90Z", RED),
    ),
    chip(222, 162, RED),
    chip(219, 149, PAPER),
    chip(224, 136, RED),
    word(name, 222, 96, 54, { fill: YELLOW, under: RED }),
  ].join("");
}
