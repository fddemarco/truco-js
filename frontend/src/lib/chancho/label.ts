import { dot, gag, INK, oval, PAPER, path, PINK, plate, RED, stroke, word } from "$lib/hub/press";

/** Chancho va: the face of whoever ends with the last letter. */
export default function chancho(name: string): string {
  return [
    plate(PINK),
    gag(
      "translateY(5px) scale(1.05, 0.86)",
      path("M74 62C52 22 34 16 18 22C16 56 30 86 58 92Z", RED),
      path("M226 62C248 22 266 16 282 22C284 56 270 86 242 92Z", RED),
    ),
    path("M50 214C30 110 72 36 150 36C228 36 270 110 250 214Z", "#f7b9b2"),
    oval(108, 82, 11, 14, "#fff"),
    oval(192, 82, 11, 14, "#fff"),
    dot(112, 86, 6),
    dot(188, 86, 6),
    stroke("M90 62C98 54 112 54 120 60M210 62C202 54 188 54 180 60", 5),
    oval(150, 112, 40, 25, PINK),
    oval(136, 112, 7, 11, INK, 1),
    oval(164, 112, 7, 11, INK, 1),
    word(name, 150, 186, 60, { fill: PAPER, under: INK }),
  ].join("");
}
