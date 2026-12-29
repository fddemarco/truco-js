/**
 * The animals of truco's teams (Los Pumas, Los Teros...), for the tabs of a partido's end: only
 * the outline, from the side, in white, since every panel they go on is dark. No colours and no
 * details inside but an eye, or the one line that tells the animal (the mulita's bands).
 * `pnpm gen-cards` writes them to static/ui/teams/<animal>.svg; which name has which animal is
 * in src/lib/teams.ts.
 *
 * `body` is the shapes that make the animal, whose outline goes around all of them together: a
 * path, or [path, width] for a round limb. `lines` are drawn as they are, and `dots` are [x, y].
 */
const WHITE = "#ffffff";
const LINE = 3;

const oval = (x, y, rx, ry = rx) =>
  `M${x - rx} ${y} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0 z`;

const CAT = [
  ["M20 28 C9 25 4 34 8 43", 3.5],
  "M16 30 C18 21 30 20 40 22 C50 24 58 21 66 18 C74 18 78 26 74 33 C70 41 58 42 48 41 C38 42 30 45 22 42 C16 40 15 35 16 30 z",
  ["M22 38 L20 48 L22 57 L25 57", 5],
  ["M35 38 L36 57 L39 57", 5],
  ["M55 36 L54 57 L57 57", 5],
  ["M68 34 L69 57 L72 57", 5],
  oval(76, 20, 10, 9),
  oval(72, 11.5, 3),
  oval(84, 23, 4.6, 3.8),
];

export const TEAM_ANIMALS = {
  puma: { body: CAT, dots: [[79, 17.5]] },
  yaguarete: {
    body: CAT,
    dots: [
      [79, 17.5],
      [27, 32],
      [38, 30],
      [49, 33],
      [60, 30],
    ],
  },
  carpincho: {
    body: [
      "M9 33 C8 20 22 14 38 15 C50 15 58 16 64 14 C68 9 78 9 84 12 C91 13 93 18 92 25 C91 30 84 31 77 31 C74 40 68 46 56 46 C42 48 28 48 18 45 C11 43 9 39 9 33 z",
      ["M20 42 L19 57 L23 57", 6],
      ["M34 42 L34 57 L38 57", 6],
      ["M52 42 L52 57 L56 57", 6],
      ["M65 38 L65 57 L69 57", 6],
      oval(67, 11, 3),
    ],
    dots: [[77, 18.5]],
  },
  vizcacha: {
    body: [
      ["M20 51 C8 53 4 43 9 34", 4],
      "M18 50 C12 33 25 21 42 21 C50 21 56 22 62 26 C70 34 68 50 58 56 C46 58 26 58 18 50 z",
      oval(71, 27, 14, 11),
      ["M63 18 L59 7", 6],
      ["M72 17 L72 6", 6],
      ["M56 55 L66 57", 4],
    ],
    dots: [[75, 24]],
  },
  mulita: {
    body: [
      ["M16 45 C10 48 5 52 2 57", 3.5],
      "M64 28 C72 24 80 28 93 41 C94 43 92 45 90 44.6 C80 44 70 46 64 42 z",
      ["M72 28 L73 14", 4.5],
      "M12 47 C10 28 24 15 41 15 C58 15 71 27 71 47 C54 52 28 52 12 47 z",
      ["M24 48 L23 57 L27 57", 4.5],
      ["M57 48 L57 57 L61 57", 4.5],
    ],
    lines: ["M30 19 C26 28 26 39 28 49", "M42 16 C41 28 41 39 41 50", "M54 19 C57 28 57 39 55 49"],
    dots: [[79, 35]],
  },
  tero: {
    body: [
      "M4 38 L14 34 C24 22 40 20 52 21 C58 21 58 14 62 10 C67 5 76 7 77 13 L90 15.6 L76.6 18 C75 28 70 36 62 40 C52 46 32 45 18 38 z",
    ],
    lines: ["M62 9.4 C56 9 51 6.6 47 2.6", "M43 45 L42 60 L47 60", "M52 44 L54 60 L59 60"],
    dots: [[69.6, 13]],
  },
  chimango: {
    body: [
      "M3 48 L18 38 C26 26 42 20 54 18 C58 10 66 6 73 8 C78 9.4 80.4 12 81 13.4 C87 13 90 18 87.4 25 C85.6 21.6 82.6 20.6 79.6 21 C77 36 66 45 52 46 C38 48 28 47 21 45 L10 53 z",
    ],
    lines: ["M46 48 L45 58 L50 58", "M55 47 L56 58 L61 58"],
    dots: [[73, 15.6]],
  },
  hornero: {
    body: [
      "M4 32 L9 26 L27 32 C34 25 44 23 52 20 C56 11 65 8 72 11 C76 12.6 78 15 78.6 17.4 L91 22 L78 24 C76 38 64 49 50 49 C40 49 31 47 25 41 z",
    ],
    lines: ["M46 51 L45 60 L50 60", "M55 50 L56 60 L61 60"],
    dots: [[70.6, 19]],
  },
  calandria: {
    body: [
      "M5 8 L13 4 L34 29 C40 25 46 23 52 21 C56 12 65 9 72 12 C76 13.6 78 16 78.6 18.6 C84 18.6 88 20.6 90.6 24.6 C86 23 82 23 78 24 C76 38 63 48 50 48 C39 48 30 45 25 37 z",
    ],
    lines: ["M46 50 L45 60 L50 60", "M55 49 L56 60 L61 60"],
    dots: [[70.6, 19.6]],
  },
  nandu: {
    body: [
      "M8 34 C10 20 24 13 38 14 C46 14 52 17 56 22 C62 21 61 12 65 6 C68 1.6 75 2 77 5.4 L86 9 L76.6 11 C72 13 70 16 68 22 C66 30 60 36 52 38 C46 40 40 41 34 40 C28 45 18 46 11 43 C8 41 7.4 38 8 34 z",
    ],
    lines: ["M36 42 L41 49 L36 61 L41 61", "M48 41 L52 49 L49 61 L54 61"],
    dots: [[71.6, 7]],
  },
};

const path = (part, extra) => {
  const [d, width] = Array.isArray(part) ? part : [part, 0];
  return `<path d="${d}"${width ? ' fill="none"' : ""} stroke-width="${width + extra}"/>`;
};

/** The drawing's insides, for a viewBox of 96 × 64. */
export function teamAnimal(animal) {
  const { body, lines = [], dots = [] } = TEAM_ANIMALS[animal];
  const parts = (color, extra) =>
    `<g fill="${color}" stroke="${color}" stroke-linecap="round" stroke-linejoin="round">${body.map((p) => path(p, extra)).join("")}</g>`;
  // The outline of all the parts at once: them grown by a line, less themselves.
  return `<mask id="outline" maskUnits="userSpaceOnUse" x="-3" y="-3" width="102" height="70">
${parts("#fff", 2 * LINE)}
${parts("#000", 0)}
</mask>
<rect x="-3" y="-3" width="102" height="70" fill="${WHITE}" mask="url(#outline)"/>
<g fill="none" stroke="${WHITE}" stroke-width="${LINE}" stroke-linecap="round" stroke-linejoin="round">${lines.map((d) => `<path d="${d}"/>`).join("")}</g>
${dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="${WHITE}"/>`).join("")}`;
}
