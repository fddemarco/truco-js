import {
  BLUE,
  circle,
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

/** Damas: a red piece jumps over a white one, which sees it coming. */
export default function damas(name: string): string {
  // The board runs away from the player: two rows of cells, the near one bigger.
  const cells = Array.from({ length: 6 }, (_, i) => {
    const far = (x: number) => 30 + x * 40;
    const near = (x: number) => -30 + x * 60;
    const mid = (x: number) => (far(x) + near(x)) / 2;
    return i % 2
      ? flat(`M${far(i)} 118H${far(i + 1)}L${mid(i + 1)} 154H${mid(i)}Z`, INK)
      : flat(`M${mid(i)} 154H${mid(i + 1)}L${near(i + 1)} 200H${near(i)}Z`, INK);
  });
  const disc = (x: number, y: number, fill: string) =>
    path(`M${x - 36} ${y}V${y + 14}A36 15 0 0 0 ${x + 36} ${y + 14}V${y}Z`, fill) +
    oval(x, y, 36, 15, fill) +
    oval(x, y, 23, 9, fill, 2);
  return [
    plate(BLUE),
    path("M30 118H270L330 200H-30Z", YELLOW),
    ...cells,
    disc(150, 142, PAPER),
    // Looking up, worried.
    circle(139, 160, 6, PAPER, 2),
    circle(161, 160, 6, PAPER, 2),
    circle(140, 157, 2, INK, 1),
    circle(162, 157, 2, INK, 1),
    stroke("M52 124C70 70 118 58 142 62", 3, PAPER),
    gag("translate(56px, 44px) rotate(10deg)", disc(186, 80, RED)),
    word(name, 150, 46, 50, { fill: YELLOW, under: RED }),
  ].join("");
}
