/**
 * The animals of truco's teams (Los Pumas, Los Teros...), for the tabs of a partido's end:
 * whole, from the side, in flat inks with a cream edge around, so they read on dark wood.
 * `pnpm gen-cards` writes them to static/ui/teams/<animal>.svg; which name has which animal is
 * in src/lib/teams.ts.
 */
const EDGE = "#fff3d6";
const INK = "#2a1708";

/** A filled shape. */
const fill = (d, color) => ({ d, color });
/** A round line: a leg, a tail, a beak's edge. */
const line = (d, color, width = 3) => ({ d, color, width });
const oval = (x, y, rx, ry, color) =>
  fill(`M${x - rx} ${y} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0 z`, color);
/** Drawn over the animal, with no edge of its own: an eye, spots, stripes. */
const mark = (shape) => ({ ...shape, mark: true });
const eye = (x, y, r = 1.7) => mark(oval(x, y, r, r, INK));

const spots = (color, ...at) => at.map(([x, y, r = 2]) => mark(oval(x, y, r, r * 0.85, color)));

/** A big cat walking: the puma and the yaguareté. */
const cat = (coat, far, muzzle) => [
  line("M20 27 C9 25 5 34 9 42 C11 46 15 46 16 43", coat, 5),
  line("M31 40 L27 58 L31 58", far, 5.5),
  line("M66 38 L70 58 L74 58", far, 5.5),
  fill(
    "M16 30 C18 21 30 20 40 22 C50 24 58 21 66 19 C74 18 78 26 74 34 C70 42 58 43 48 42 C38 43 30 46 22 42 C16 40 15 35 16 30 z",
    coat,
  ),
  line("M23 38 L19 47 L22 58 L26 58", coat, 6.5),
  line("M61 36 L60 58 L65 58", coat, 6.5),
  oval(69, 12, 3.4, 3.6, far),
  oval(76, 20, 10.5, 9.5, coat),
  oval(76.5, 11.5, 3.6, 3.8, coat),
  oval(84, 23.5, 5.2, 4.2, muzzle),
  mark(fill("M86 19.6 l4 .4 -2 3 z", INK)),
  mark(line("M88 23 q-2 3 -5 2.4", INK, 1.1)),
  eye(79.5, 17.5),
];

export const TEAM_ANIMALS = {
  puma: cat("#d99a4e", "#b0742f", "#fbe7c6"),
  yaguarete: [
    ...cat("#efa52d", "#c67d17", "#fff1d2"),
    ...spots(
      INK,
      ...[
        [24, 28],
        [31, 25],
        [38, 27],
        [45, 27],
        [52, 26],
        [59, 24],
        [66, 25],
        [27, 35],
        [34, 33],
      ],
      ...[
        [41, 35],
        [48, 34],
        [55, 33],
        [62, 32],
        [69, 32],
        [21, 46, 1.6],
        [60, 45, 1.6],
      ],
      ...[
        [60, 51, 1.5],
        [22, 53, 1.5],
        [70, 16, 1.4],
        [74, 13.5, 1.2],
        [71, 22, 1.5],
        [9, 37, 1.6],
      ],
    ),
  ],
  carpincho: [
    line("M30 42 L29 57 L33 57", "#6d421f", 7),
    line("M62 42 L63 57 L67 57", "#6d421f", 7),
    fill(
      "M9 34 C8 20 22 14 38 15 C50 15 58 16 64 14 C68 9 78 9 84 12 C91 13 93 18 92 25 C91 30 84 31 77 31 C74 40 68 47 56 47 C42 49 28 49 18 46 C11 44 9 40 9 34 z",
      "#a0683a",
    ),
    line("M21 43 L19 57 L24 57", "#a0683a", 8),
    line("M55 43 L54 57 L59 57", "#a0683a", 8),
    oval(67, 11, 3.2, 3.4, "#7d4e27"),
    mark(
      fill("M86 12.6 C91 13 93 18 92 25 C91 28 88 29.6 85 30 C86 24 87 18 86 12.6 z", "#7d4e27"),
    ),
    mark(oval(89.5, 17.5, 1.3, 1.7, INK)),
    mark(line("M89 26 q-4 1.6 -8 .6", INK, 1.1)),
    eye(76, 17),
  ],
  vizcacha: [
    line("M22 48 C10 50 5 42 9 33 C11 28 16 28 16 32", "#77706a", 5.5),
    fill(
      "M20 50 C14 34 26 20 42 20 C50 20 56 22 60 26 C70 34 68 50 58 55 C46 59 26 59 20 50 z",
      "#9a928a",
    ),
    fill("M52 38 C60 36 66 42 62 50 C58 55 50 56 46 54 C46 48 47 41 52 38 z", "#f1ebe2"),
    oval(32, 56, 9, 3.6, "#77706a"),
    line("M60 47 L64 53", "#77706a", 4),
    oval(59, 11, 4, 6, "#77706a"),
    oval(68, 23, 14.5, 12, "#9a928a"),
    oval(66.5, 11, 4.2, 6.4, "#9a928a"),
    mark(oval(66.8, 11.5, 2, 4, "#e7b9a5")),
    mark(fill("M57 26 C65 22 74 22 82 25 L82.3 28 C74 26 65 27 58 31 z", INK)),
    mark(fill("M58.5 31.4 C66 27.4 74 26.6 82 28.6 C80 34 70 36.5 63 34 z", "#f1ebe2")),
    mark(fill("M66 17 C72 15 78 18 80.5 22 C76 20.6 70 20 66 20.4 z", "#f1ebe2")),
    mark(oval(82, 24.5, 1.9, 1.6, "#e7b9a5")),
    eye(73, 21.2, 1.9),
    mark(line("M78 29 l9 -1 M78 30.6 l8.4 2", INK, 0.8)),
  ],
  mulita: [
    line("M16 45 C10 48 5 52 2 57", "#8d7a63", 4.5),
    line("M30 48 L28 57 L33 57", "#7a684f", 6),
    line("M60 48 L61 57 L66 57", "#7a684f", 6),
    line("M70 20 L68 10", "#a8937a", 5),
    fill("M64 28 C72 24 80 28 93 41 C94 43 92 45 90 44.6 C80 44 70 46 64 42 z", "#c0aa8d"),
    line("M73.5 28 L75 12", "#c0aa8d", 6),
    fill("M12 48 C10 28 24 15 41 15 C58 15 71 27 71 48 C54 53 28 53 12 48 z", "#a8937a"),
    mark(line("M27 19.5 C22 28 21 40 23 50.4", "#5f4e39", 1.8)),
    mark(line("M34.4 16.4 C31 27 30.4 40 31.4 51.2", "#5f4e39", 1.8)),
    mark(line("M42 15.4 C41 27 41 40 41 51.6", "#5f4e39", 1.8)),
    mark(line("M49.6 16.6 C52 27 52.2 40 51 51.2", "#5f4e39", 1.8)),
    mark(line("M57 20 C61 29 62 40 60.6 50.4", "#5f4e39", 1.8)),
    line("M22 50 L21 57 L25 57", "#c0aa8d", 5.5),
    line("M55 50 L55 57 L59 57", "#c0aa8d", 5.5),
    eye(79, 34.6),
    mark(oval(91.6, 42, 1.4, 1.4, INK)),
  ],
  tero: [
    line("M42 42 L41 59 L46 59", "#c9372c", 2.6),
    line("M49 42 L51 59 L56 59", "#c9372c", 2.6),
    fill("M4 37 L22 28 L26 38 z", "#241a14"),
    line("M62 12 C56 10 52 8 48 4", "#241a14", 2.4),
    fill(
      "M14 34 C24 22 40 20 52 21 C58 21 58 14 62 10 C67 5 76 7 77 14 C77 22 72 34 62 40 C52 46 32 45 14 34 z",
      "#a89a8a",
    ),
    mark(
      fill(
        "M74 17 C74 24 70 34 62 40 C56 43.4 46 44 36 42 C46 41 56 37 60 28 C62 22 68 22 74 17 z",
        "#fffaf0",
      ),
    ),
    mark(
      fill("M66 17 C70 21 75.6 20 76.4 18 C75 26 71 33 65 37.6 C60 33 60 23 66 17 z", "#241a14"),
    ),
    mark(fill("M16 34 C26 25 40 25 50 28 C46 36 30 39 16 34 z", "#7f7162")),
    mark(fill("M72 7.6 C75.6 9 77.4 12 77 16 L72 14 z", "#241a14")),
    line("M78 13.4 L83 14.4", "#d9483b", 3),
    line("M85 14.8 L88 15.4", INK, 2.6),
    mark(oval(70.6, 12, 2.1, 2.1, "#d9483b")),
    eye(70.6, 12, 1.1),
  ],
  chimango: [
    line("M46 44 L45 56 L52 57 M45 56 L40 58", "#e0b04a", 3),
    line("M53 43 L55 56 L62 57 M55 56 L50 58", "#e0b04a", 3),
    fill("M3 47 L24 32 L32 42 L10 52 z", "#7a4a26"),
    fill(
      "M16 42 C24 26 42 20 54 18 C58 10 66 6 73 8 C81 10 82 18 79 25 C76 36 66 45 52 46 C38 48 26 47 16 42 z",
      "#c08a55",
    ),
    mark(fill("M16 42 C24 28 40 23 54 24 C58 34 44 43 30 43.6 C24 44 20 43.6 16 42 z", "#7a4a26")),
    mark(line("M27 40 C34 39 42 36 47 31 M34 42.4 C41 41 47 38 51 33", "#5a3318", 1.5)),
    mark(line("M60 28 l2 3 M66 25 l2 3 M58 36 l2 2.6 M65 33 l1.6 2.6", "#7a4a26", 1.6)),
    fill("M79 13 C86 13 89 17 87 24 C85 21 82 20.4 79 20.4 z", "#f0d9a0"),
    mark(fill("M84 14.4 C88 16 88.6 20 87 24 C86 21.6 85 20.6 83.4 20.2 z", INK)),
    mark(line("M70 12.4 L77 14", "#5a3318", 1.8)),
    eye(74, 15.6),
  ],
  hornero: [
    line("M46 46 L44 57 L50 57", "#6b4a35", 2.8),
    line("M53 46 L54 57 L60 57", "#6b4a35", 2.8),
    fill("M4 34 L10 28 L34 34 L28 44 z", "#b5502a"),
    fill(
      "M22 38 C28 26 42 24 52 20 C56 11 65 8 72 11 C80 14 81 23 77 31 C73 42 62 49 50 49 C38 49 28 46 22 38 z",
      "#c9793f",
    ),
    mark(
      fill(
        "M76 21 C78 27 75 36 68 42 C62 47 54 49 46 48.6 C56 44 62 36 64 28 C68 27 73 25 76 21 z",
        "#f6e2c4",
      ),
    ),
    mark(fill("M22 38 C30 28 44 27 54 29 C54 38 42 43 30 43.6 C27 42.6 24 41 22 38 z", "#9c552a")),
    mark(line("M61 17.4 C66 15 72 15 76 17.6", "#f6e2c4", 2)),
    fill("M78.4 17 L90 21.6 L78.6 22.6 z", "#5b4636"),
    eye(72, 19.2),
  ],
  calandria: [
    line("M46 45 L44 57 L50 57", "#4b4038", 2.8),
    line("M53 45 L54 57 L60 57", "#4b4038", 2.8),
    fill("M5 8 L13 5 L36 32 L27 39 z", "#5d5148"),
    mark(line("M8.6 9.4 L29 36", "#fffaf0", 2.6)),
    fill(
      "M24 36 C30 26 43 25 52 21 C56 12 65 9 72 12 C79 15 80 23 76 31 C72 41 62 48 50 48 C38 48 29 45 24 36 z",
      "#a3968a",
    ),
    mark(
      fill(
        "M75.6 22 C77 28 74 36 67 41.6 C61 46 54 48 46 47.6 C56 43 61 36 63 28 C68 27 73 26 75.6 22 z",
        "#fffaf0",
      ),
    ),
    mark(fill("M24 36 C32 28 45 28 54 30 C54 38 43 43 31 43 C28 41.6 26 39.6 24 36 z", "#6f6157")),
    mark(line("M34 38.6 C40 38.4 46 36.4 50 33", "#fffaf0", 1.8)),
    mark(line("M60 17.4 C65 14.6 72 14.8 76 18", "#fffaf0", 2.4)),
    mark(line("M66 20.4 L77.6 20", INK, 1.6)),
    line("M79 19.4 C84 19.6 87 20.6 89.6 23", "#3b312a", 2.6),
    eye(71.4, 20),
  ],
  nandu: [
    line("M36 36 L42 46 L35 60 L41 60", "#a08a72", 3.4),
    line("M46 36 L51 47 L48 60 L54 60", "#c2ab90", 3.4),
    line("M56 26 C66 26 63 12 68 7", "#c2ab90", 5),
    fill(
      "M8 34 C10 20 24 13 38 14 C50 14 60 20 60 28 C58 37 46 41 34 40 C28 45 18 46 12 43 C16 41 17 40 18 38 C14 39 10 38 8 34 z",
      "#8d7d6d",
    ),
    mark(
      line(
        "M16 30 C22 32 26 36 24 41 M25 24 C32 28 35 33 33 39 M36 20 C43 25 45 31 42 38",
        "#5f5145",
        1.8,
      ),
    ),
    oval(70.4, 7.6, 5.6, 4.4, "#c2ab90"),
    fill("M74.6 5.6 L84 9 L74.6 10.6 z", "#7a664f"),
    mark(line("M65.6 5 C67.6 3.2 71 3 73 4.4", "#3b2c20", 1.8)),
    eye(71.4, 7.2, 1.4),
  ],
};

function shape({ d, color, width }) {
  return width
    ? `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<path d="${d}" fill="${color}"/>`;
}

/** The drawing's insides, for a viewBox of 96 × 64. */
export function teamAnimal(animal) {
  const shapes = TEAM_ANIMALS[animal];
  const edge = shapes
    .filter((s) => !s.mark)
    .map(
      ({ d, width = 0 }) =>
        `<path d="${d}"${width ? ' fill="none"' : ""} stroke-width="${width + 3.6}"/>`,
    );
  return `<g fill="${EDGE}" stroke="${EDGE}" stroke-linecap="round" stroke-linejoin="round">${edge.join("")}</g>
${shapes.map(shape).join("\n")}`;
}
