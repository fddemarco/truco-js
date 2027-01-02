/**
 * The animals of truco's teams (Los Pumas, Los Teros...), for the tabs of a match's end: only
 * the outline, in white, since every panel they go on is dark. No colours, and no details inside
 * but a face or what tells the animal (the armadillo's bands). Each has a pose of its own, so that
 * two are told apart by their shape alone at the size of a tab, and none stands on four legs from
 * the side: with no perspective they are a row of posts.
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

export const TEAM_ANIMALS = {
  // leaping
  puma: {
    body: [
      ["M20 32 C12 34 8 28 4 20", 3.5],
      "M16 34 C18 25 30 24 42 22 C52 20 60 15 68 13 C76 14 77 24 71 29 C62 36 50 35 42 36 C34 38 28 44 21 42 C16 40 15 37 16 34 z",
      ["M21 38 L16 47 L6 54", 5],
      ["M27 38 L25 48 L16 57", 5],
      ["M64 28 L76 35 L87 34", 5],
      ["M58 30 L69 41 L80 43", 5],
      oval(78, 15, 9.5, 8.5),
      oval(73, 7.5, 3),
      oval(86, 18, 4.4, 3.6),
    ],
    dots: [[81, 13]],
  },
  // its face, from the front
  jaguar: {
    body: [oval(48, 33, 25, 23), oval(28, 13, 8), oval(68, 13, 8), ["M39 45 H57", 16]],
    lines: ["M43 38 H53 L48 43 z", "M48 43 V47 M41 49 C44 52 47 50 48 47 C49 50 52 52 55 49"],
    dots: [
      [38, 29],
      [58, 29],
      [48, 16],
      [40, 19],
      [56, 19],
      [29, 37],
      [67, 37],
    ],
  },
  // in the water up to its back
  capybara: {
    body: [
      "M8 44 C8 30 20 24 34 24 C44 24 50 24 54 18 C58 10 68 8 78 11 C88 12 91 18 90 26 C89 33 82 35 74 35 C72 38 71 41 71 44 z",
      oval(60, 10, 3.6),
    ],
    lines: [
      "M2 54 C8 49 12 49 18 54 C24 59 28 59 34 54 C40 49 44 49 50 54 C56 59 60 59 66 54 C72 49 76 49 82 54 C86 57 90 58 94 55",
    ],
    dots: [[73, 18.5]],
  },
  // sitting up, from the front
  viscacha: {
    body: [
      "M48 26 C62 28 68 42 65 52 C62 59 34 59 31 52 C28 42 34 28 48 26 z",
      ["M37 57 H42", 5],
      ["M54 57 H59", 5],
      oval(48, 22, 15, 11.5),
      ["M39 12 L36 3", 6.5],
      ["M57 12 L60 3", 6.5],
    ],
    lines: ["M44 41 V45 M52 41 V45", "M28 22 L20 20 M28 27 L20 29 M68 22 L76 20 M68 27 L76 29"],
    dots: [
      [42, 20],
      [54, 20],
      [48, 26],
    ],
  },
  armadillo: {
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
  // standing tall, with its crest
  lapwing: {
    body: [
      "M16 40 L28 32 C34 23 44 21 54 20 C59 18 58 12 61 8 C65 3 74 4 76 10 L88 12.6 L75.6 15 C74 26 68 34 58 37 C48 40 36 39 28 37 z",
    ],
    lines: [
      "M60 7.4 C54 7 48 5 43 1",
      "M46 41 L43 50 L46 60 L52 60",
      "M54 41 L57 50 L55 60 L61 60",
    ],
    dots: [[68.6, 10.4]],
  },
  // flying, from below
  caracara: {
    body: [
      "M41 25 C33 17 20 13 3 18 L9 23 L7 28 L14 30 L14 35 L22 35 L24 40 C31 39 37 39 41 41 L38 59 L48 55 L58 59 L55 41 C59 39 65 39 72 40 L74 35 L82 35 L82 30 L89 28 L87 23 L93 18 C76 13 63 17 55 25 z",
      "M41 26 V11 C41 1 54 0 56 7 C62 7 63 12 60.5 16 C58 13.4 55 13.4 55 16 V26 z",
    ],
    dots: [[49.5, 9]],
  },
  // looking out of its mud oven, on a branch
  ovenbird: {
    body: ["M14 55 C10 26 26 6 48 6 C70 6 86 26 82 55 z"],
    lines: [
      "M4 58 H92",
      "M34 55 C32 36 38 24 49 23 C60 23 66 34 65 42",
      "M41 55 C39 44 43 35 51 35 C57 35 60 38 61 41 L72 45 L61 48 C60 51 60 53 60 55",
    ],
    dots: [[53, 42]],
  },
  // singing, with its tail up
  mockingbird: {
    body: [
      "M7 6 L15 3 L32 31 C38 29 43 28 48 25 C49 14 57 8 65 10 C69 11 72 13 73 15 L84 6 L79 18 L87 23 L74 24 C73 40 60 50 47 50 C36 50 27 47 23 38 z",
    ],
    lines: ["M43 52 L42 60 L47 60", "M52 52 L53 60 L58 60"],
    dots: [[65, 18]],
  },
  // running
  rhea: {
    body: [
      "M10 34 C9 23 22 18 34 20 C44 21 50 26 55 28 C62 27 63 14 66 6 C68 0 77 0 79 5 L89 9 L78 11 C73 12 73 20 71 29 C69 37 60 41 50 41 C38 43 26 45 17 41 C13 40 10 38 10 34 z",
    ],
    lines: ["M35 45 L24 48 L16 59 L11 56", "M46 44 L60 47 L64 59 L70 58"],
    dots: [[72.6, 6.4]],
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
