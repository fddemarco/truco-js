import {
  at,
  BLUE,
  dot,
  flat,
  gag,
  GREEN,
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

/** Mahjong: the layout everyone knows, the tortuga, walking off with the tiles. */
export default function mahjong(name: string): string {
  const [first, ...rest] = name.split(" ");
  const tile = (x: number, y: number, mark: string) =>
    path(`M${x} ${y}h26v32h-26Z`, PAPER, 2.5) + at(`translate(${x + 14} ${y + 17})`, mark);
  const ball = dot(0, 0, 7.5, RED) + dot(0, 0, 3, PAPER);
  const bam = stroke("M-4 -8V8M4 -8V8", 4, GREEN);
  const leaf = stroke("M-6 -7H6V3H-6ZM0 -11V11", 3, BLUE);
  return [
    plate(YELLOW),
    flat("M0 128H300V200H0Z", GREEN),
    stroke("M0 128H300", 3),
    gag(
      "translateX(9px)",
      path(
        "M196 112C214 116 214 84 232 78C252 72 268 86 262 102C256 118 236 114 226 130L196 132Z",
        GREEN,
      ),
      dot(246, 91, 4),
      stroke("M262 101C256 105 250 104 247 102", 3),
    ),
    path("M64 118C50 116 40 126 34 134C48 136 60 134 70 128Z", GREEN),
    path("M74 120H104V146C98 152 80 152 74 146Z", GREEN),
    path("M168 120H198V146C192 152 174 152 168 146Z", GREEN),
    rect(60, 108, 152, 18, 8, RED),
    ...[71, 97, 123, 149, 175].map((x, i) => tile(x, 76, [bam, ball, leaf, ball, bam][i])),
    ...[84, 110, 136, 162].map((x, i) => tile(x, 44, [leaf, bam, ball, leaf][i])),
    ...[110, 136].map((x, i) => tile(x, 12, [ball, bam][i])),
    word(first, 14, 186, 46, { fill: PAPER, under: INK, anchor: "start" }),
    word(rest.join(" "), 288, 186, 34, { fill: YELLOW, under: INK, anchor: "end" }),
  ].join("");
}
