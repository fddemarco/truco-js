/**
 * The labels printed on the hub's matchboxes: one drawing per game, on a 300×200 plate, with
 * the few inks and the slightly shifted colours of cheap old printing. They are SVG strings,
 * drawn inline by Matchbox.svelte so that the name takes the page's font and one part of each
 * drawing (`class="gag"`) can move when the box is pointed at.
 */
import type { GameId } from "$lib/games";

const RED = "#cf3a22";
const YELLOW = "#f3b229";
const BLUE = "#1f4b99";
const GREEN = "#1b7a55";
const SKY = "#7fc0c7";
const PINK = "#f09a9c";
const INK = "#1d1512";
const PAPER = "#f6e7c4";

/** How far the colours land from their outline: the plates never quite matched. */
const SHIFT = "translate(2.2 1.8)";

type Attrs = Record<string, string | number>;
const attrs = (a: Attrs): string =>
  Object.entries(a)
    .map(([k, v]) => ` ${k}="${v}"`)
    .join("");

/** A shape printed twice: its colour, a little off, then its outline. */
function shape(tag: string, a: Attrs, fill: string, line = 3): string {
  const at = attrs(a);
  return `<${tag}${at} fill="${fill}" transform="${SHIFT}"/><${tag}${at} fill="none" stroke="${INK}" stroke-width="${line}" stroke-linejoin="round" stroke-linecap="round"/>`;
}
const path = (d: string, fill: string, line?: number) => shape("path", { d }, fill, line);
const circle = (cx: number, cy: number, r: number, fill: string, line?: number) =>
  shape("circle", { cx, cy, r }, fill, line);
const oval = (cx: number, cy: number, rx: number, ry: number, fill: string, line?: number) =>
  shape("ellipse", { cx, cy, rx, ry }, fill, line);
const rect = (
  x: number,
  y: number,
  width: number,
  height: number,
  rx: number,
  fill: string,
  line?: number,
) => shape("rect", { x, y, width, height, rx }, fill, line);
/** One ink and no outline. */
const flat = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
const dot = (cx: number, cy: number, r: number, fill = INK) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
const stroke = (d: string, width = 3, color = INK) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const at = (transform: string, ...inner: string[]) =>
  `<g transform="${transform}">${inner.join("")}</g>`;
/** The part that moves when the box is pointed at; how, in Matchbox.svelte by game. */
const gag = (...inner: string[]) => `<g class="gag">${inner.join("")}</g>`;
const plate = (color: string) => `<rect width="300" height="200" fill="${color}"/>`;
const frame = (color: string, inset = 8, width = 3) =>
  `<rect x="${inset}" y="${inset}" width="${300 - inset * 2}" height="${200 - inset * 2}" rx="3" fill="none" stroke="${color}" stroke-width="${width}"/>`;

/** Rays from a point to past the edges. */
function rays(cx: number, cy: number, n: number, color: string): string {
  const step = (Math.PI * 2) / n;
  const p = (a: number) =>
    `${(cx + Math.cos(a) * 420).toFixed(1)} ${(cy + Math.sin(a) * 420).toFixed(1)}`;
  return Array.from({ length: n }, (_, i) =>
    flat(`M${cx} ${cy}L${p(i * step)}L${p((i + 0.5) * step)}Z`, color),
  ).join("");
}

interface Lettering {
  fill: string;
  /** The ink of the copy printed under it, down and to the right. */
  under?: string;
  anchor?: "start" | "middle" | "end";
  turn?: number;
  /** The ink around the letters. */
  line?: string;
}

/** The game's name, or a line of it, in the sign painters' face, inked around so that it stands
 * out from any plate. */
function word(text: string, x: number, y: number, size: number, o: Lettering): string {
  const { fill, under, anchor = "middle", turn, line: around = INK } = o;
  const line = (dx: number, color: string) =>
    `<text x="${x + dx}" y="${y + dx}" font-size="${size}" text-anchor="${anchor}" fill="${color}" stroke="${around}" stroke-width="${(size * 0.13).toFixed(1)}" stroke-linejoin="round" paint-order="stroke">${text}</text>`;
  const both = (under ? line(size * 0.055, under) : "") + line(0, fill);
  return turn ? `<g transform="rotate(${turn} ${x} ${y})">${both}</g>` : both;
}

const card = (x: number, y: number, turn: number, fill: string, inner = "") =>
  at(
    `translate(${x} ${y}) rotate(${turn})`,
    rect(-19, -29, 38, 58, 4, PAPER),
    `<rect x="-14" y="-24" width="28" height="48" rx="2" fill="${fill}"/>`,
    inner,
  );

/** Truco: a man in a boina gives the seña of the ancho de espadas, his eyebrows up. */
function truco(name: string): string {
  return [
    plate(YELLOW),
    rays(92, 96, 14, "#ee9a26"),
    frame(INK, 7, 3),
    path("M22 193C24 160 48 148 92 148C138 148 160 160 164 193Z", BLUE),
    path("M66 147L92 172L119 147L112 138H72Z", RED),
    oval(51, 98, 9, 13, PAPER),
    oval(133, 98, 9, 13, PAPER),
    path("M54 78C54 50 130 50 130 78V104C130 134 112 150 92 150C72 150 54 134 54 104Z", PAPER),
    dot(66, 116, 8, PINK),
    dot(119, 116, 8, PINK),
    path("M40 66C34 34 72 18 102 22C140 26 156 46 146 62C120 54 68 54 40 66Z", INK),
    stroke("M97 21L101 11", 5),
    oval(76, 94, 8, 9, "#fff", 2.5),
    oval(108, 94, 8, 9, "#fff", 2.5),
    dot(79, 95, 4),
    dot(111, 95, 4),
    gag(stroke("M62 80C66 70 80 69 86 75", 7), stroke("M99 75C105 69 119 70 122 80", 7)),
    path("M92 92C88 106 80 112 88 117C94 120 102 118 102 113", PAPER),
    path(
      "M92 120C84 116 66 118 56 130C68 134 84 134 92 127C100 134 116 134 128 130C118 118 100 116 92 120Z",
      INK,
    ),
    card(120, 168, -16, RED),
    card(141, 163, 2, RED),
    card(162, 167, 20, RED),
    path("M106 193C108 180 122 176 140 181C156 176 172 184 172 193Z", PAPER),
    word(name, 222, 106, 60, { fill: RED, under: INK, turn: -7 }),
    stroke("M178 131C200 122 240 117 272 116", 6),
  ].join("");
}

/** Escoba de 15: the broom takes the coins with it. */
function escoba(name: string): string {
  const [first, rest] = [name.split(" ")[0], name.split(" ").slice(1).join(" ")];
  const coin = (x: number, y: number, r: number) =>
    circle(x, y, r, YELLOW) + `<circle cx="${x}" cy="${y}" r="${r * 0.5}" fill="${RED}"/>`;
  return [
    plate(BLUE),
    flat("M0 164H300V200H0Z", PAPER),
    stroke("M0 164H300", 3),
    coin(38, 158, 15),
    coin(66, 172, 13),
    coin(20, 178, 11),
    gag(
      at(
        "translate(92 160) rotate(24)",
        rect(-5, -170, 10, 118, 4, RED),
        path("M-17 -56H17L36 16C16 8 -16 8 -36 16Z", YELLOW),
        rect(-19, -62, 38, 15, 4, RED),
        stroke("M-12 -40L-20 8M0 -40V6M12 -40L20 8", 2.5),
      ),
    ),
    word(first, 218, 76, 52, { fill: PAPER, under: INK }),
    word(rest, 218, 134, 56, { fill: YELLOW, under: INK }),
  ].join("");
}

/** Chinchón: whoever has little left in hand cuts. */
function chinchon(name: string): string {
  const blade = (side: 1 | -1) =>
    at(
      `scale(1 ${side})`,
      path("M0 -7L108 -15C114 -15 114 -8 108 -6L4 6Z", PAPER),
      stroke("M0 0L-24 13", 9),
      oval(-44, 25, 23, 14, YELLOW),
      oval(-44, 25, 12, 6, RED, 2.5),
    );
  return [
    plate(RED),
    frame(PAPER, 8, 2.5),
    at(
      "translate(214 74) rotate(9)",
      path("M-52 -46H50V-4L-52 2Z", PAPER),
      path("M-52 10L50 4V48H-52Z", PAPER),
      path("M-14 -36H16C16 -18 10 -10 1 -10C-8 -10 -14 -18 -14 -36Z", BLUE),
      path("M-10 40L-3 18H5L12 40Z", BLUE),
    ),
    at(
      "translate(110 82) rotate(4)",
      `<g class="gag blade-a">${blade(1)}</g>`,
      `<g class="gag blade-b">${blade(-1)}</g>`,
      circle(4, 0, 5, YELLOW, 2.5),
    ),
    word(name, 150, 180, 62, { fill: YELLOW, under: INK }),
  ].join("");
}

/** Conga: the drums, with the as de oros that plays as comodín on the front one. */
function conga(name: string): string {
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
    `<g class="gag drum-a">${drum(98, 0.92, RED)}</g>`,
    `<g class="gag drum-b">${drum(52, 1.02, YELLOW)}${at("translate(53 118)", circle(0, 0, 13, PAPER, 2.5), sun, dot(0, 0, 6, RED))}</g>`,
    word(name, 210, 120, 62, { fill: PAPER, under: INK, turn: -5 }),
  ].join("");
}

/** Chancho va: the face of whoever ends with the last letter. */
function chancho(name: string): string {
  return [
    plate(PINK),
    gag(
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

/** Casita robada: the house has been stolen, and runs. */
function casita(name: string): string {
  const [first, ...rest] = name.split(" ");
  return [
    plate(YELLOW),
    flat("M0 172H300V200H0Z", RED),
    stroke("M0 172H300", 3),
    stroke("M8 78H40M2 100H34M10 122H38", 5),
    gag(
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

/** Canasta: the basket, full. */
function canasta(name: string): string {
  const weave = Array.from({ length: 4 }, (_, row) =>
    Array.from({ length: 8 - (row >> 1) }, (_, i) => {
      const x = 74 + (row >> 1) * 9 + i * 20 + (row % 2) * 8;
      const y = 105 + row * 12;
      return stroke(`M${x} ${y}H${x + 11}`, 5, row % 2 ? RED : INK);
    }).join(""),
  ).join("");
  const heart = "M0 12C-20 -2 -12 -16 0 -7C12 -16 20 -2 0 12Z";
  const spade = "M0 -14C20 0 12 13 2 7L5 15H-5L-2 7C-12 13 -20 0 0 -14Z";
  const at7 = (x: number, y: number, r: number, d: string, color: string) =>
    at(
      `translate(${x} ${y}) rotate(${r})`,
      rect(-22, -34, 44, 68, 4, PAPER),
      at("translate(0 -12)", flat(d, color)),
    );
  return [
    plate(SKY),
    frame(PAPER, 8, 4),
    gag(
      at7(100, 66, -22, spade, INK),
      at7(200, 66, 22, heart, RED),
      at7(133, 54, -7, heart, RED),
      at7(168, 54, 8, spade, INK),
    ),
    path("M58 92H242L226 146H74Z", YELLOW),
    weave,
    rect(50, 82, 200, 15, 7, RED),
    word(name, 150, 186, 48, { fill: PAPER, under: INK }),
  ].join("");
}

/** Póker: the as de picas, with a poker face. */
function poker(name: string): string {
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
    gag(flat("M38 84H134V90C132 114 100 114 94 94C90 88 82 88 78 94C72 114 40 114 38 90Z", RED)),
    chip(222, 162, RED),
    chip(219, 149, PAPER),
    chip(224, 136, RED),
    word(name, 222, 96, 54, { fill: YELLOW, under: RED }),
  ].join("");
}

/** Dominó: one falls, they all fall. */
function domino(name: string): string {
  // prettier-ignore
  const PIPS: Record<number, [number, number][]> = {
    1: [[0, 0]],
    2: [[-8, -8], [8, 8]],
    3: [[-8, -8], [0, 0], [8, 8]],
    5: [[-8, -8], [8, -8], [0, 0], [-8, 8], [8, 8]],
    6: [[-8, -9], [8, -9], [-8, 0], [8, 0], [-8, 9], [8, 9]],
  };
  const tile = (x: number, turn: number, a: number, b: number) =>
    `<g transform="translate(${x} 124) rotate(${turn})"><g class="gag">${[
      rect(-38, -76, 38, 76, 5, INK),
      stroke("M-31 -38H-7", 2.5, PAPER),
      ...PIPS[a].map(([px, py]) => dot(-19 + px, -57 + py, 3.8, PAPER)),
      ...PIPS[b].map(([px, py]) => dot(-19 + px, -19 + py, 3.8, PAPER)),
    ].join("")}</g></g>`;
  return [
    plate(PAPER),
    flat("M0 124H300V200H0Z", RED),
    stroke("M0 124H300", 3),
    tile(72, 0, 6, 6),
    tile(126, 7, 5, 3),
    tile(182, 20, 2, 5),
    tile(246, 42, 6, 1),
    word(name, 150, 184, 64, { fill: PAPER, under: INK }),
  ].join("");
}

/** The word game: an enamelled sign with a letter coming off its nail. */
function palabras(name: string): string {
  const letters = [...name.toUpperCase()];
  const w = 252 / letters.length;
  const tile = (c: string) =>
    rect(-w / 2 + 2, 0, w - 4, 46, 4, PAPER) +
    `<text x="0" y="37" font-size="40" text-anchor="middle" fill="${INK}">${c}</text>` +
    dot(0, 5, 2.2, RED);
  const last = letters.length - 2;
  return [
    plate(GREEN),
    stroke("M52 0V52M248 0V52", 4),
    rect(10, 46, 280, 104, 10, BLUE, 4),
    `<rect x="18" y="54" width="264" height="88" rx="6" fill="none" stroke="${YELLOW}" stroke-width="3"/>`,
    ...letters.map((c, i) => {
      const x = 24 + w * (i + 0.5);
      return i === last
        ? at(`translate(${x} 76) rotate(17)`, gag(tile(c)))
        : at(`translate(${x} 74)`, tile(c));
    }),
    stroke("M30 176H120M136 176H206M222 176H270", 8, YELLOW),
  ].join("");
}

/** Generala: a die in uniform. */
function generala(name: string): string {
  return [
    plate(RED),
    rays(84, 100, 12, "#b92f1b"),
    path("M20 200C22 172 44 162 84 162C124 162 146 172 148 200Z", BLUE),
    path("M16 184C18 166 34 162 46 168L44 184Z", YELLOW),
    path("M152 184C150 166 134 162 122 168L124 184Z", YELLOW),
    stroke("M20 184V194M28 184V194M36 184V194M132 184V194M140 184V194M148 184V194", 3),
    rect(40, 70, 88, 90, 16, PAPER),
    dot(60, 98, 8),
    dot(108, 98, 8),
    dot(84, 116, 8, RED),
    dot(60, 138, 8),
    dot(108, 138, 8),
    stroke("M52 84L68 88M116 84L100 88", 5),
    gag(
      path("M12 74C30 66 42 24 84 20C126 24 138 66 156 74C130 88 38 88 12 74Z", BLUE),
      stroke("M20 73C48 82 120 82 148 73", 5, YELLOW),
      circle(84, 48, 12, YELLOW),
      dot(84, 48, 5, RED),
    ),
    word(name, 226, 112, 39, { fill: YELLOW, under: INK, turn: -6 }),
    stroke("M172 136C196 127 236 122 276 121", 5, PAPER),
  ].join("");
}

/** Batalla naval: the battleship against the sun. */
function naval(name: string): string {
  const [first, ...rest] = name.split(" ");
  const waves = (y: number, x: number) =>
    `M${x} ${y}` + Array.from({ length: 9 }, () => "q10 -12 20 0t20 0").join("");
  return [
    plate(PAPER),
    rays(196, 118, 18, YELLOW),
    circle(196, 118, 46, RED),
    gag(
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

/** Solitario: an ombú by itself on the plain, and the moon for company. */
function solitario(name: string): string {
  const [first, ...rest] = name.split(" ");
  return [
    plate("#17305f"),
    dot(34, 30, 2.2, PAPER),
    dot(126, 22, 2.2, PAPER),
    dot(168, 60, 1.8, PAPER),
    dot(186, 26, 2.2, PAPER),
    dot(20, 84, 1.8, PAPER),
    gag(circle(236, 48, 28, YELLOW), flat("M246 24A28 28 0 0 1 246 74A34 34 0 0 0 246 24Z", RED)),
    flat("M0 148C70 138 230 138 300 148V200H0Z", GREEN),
    stroke("M0 148C70 138 230 138 300 148", 3),
    path(
      "M70 152C82 136 80 122 74 104L88 98L94 112L102 92L114 98C108 122 110 138 126 152C112 148 106 156 98 151C90 156 82 148 70 152Z",
      RED,
    ),
    path(
      "M30 92C14 78 28 56 46 60C48 38 78 32 90 44C108 30 136 40 136 58C156 58 166 82 148 94C134 106 118 98 110 100C98 108 84 104 76 100C60 108 40 106 30 92Z",
      GREEN,
    ),
    stroke("M52 78C58 72 66 72 72 78M98 66C104 60 114 60 120 66M112 86C116 82 124 82 128 86", 3),
    word(first, 216, 126, 42, { fill: PAPER, under: INK }),
    word(rest.join(" "), 150, 188, 42, { fill: YELLOW, under: INK }),
  ].join("");
}

/** Mahjong: the layout everyone knows, the tortuga, walking off with the tiles. */
function mahjong(name: string): string {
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

/** ¿Dónde está la bolita?: the cups know, and won't say. */
function bolita(name: string): string {
  const words = name.split(" ");
  const cup = (x: number, look: number) =>
    at(
      `translate(${x} 0)`,
      path("M-25 104H25L36 170C20 178 -20 178 -36 170Z", BLUE),
      stroke("M-33 158C-16 165 16 165 33 158", 4, PAPER),
      oval(-10, 128, 8, 9, "#fff", 2.5),
      oval(10, 128, 8, 9, "#fff", 2.5),
      dot(-10 + look, 129, 4),
      dot(10 + look, 129, 4),
    );
  return [
    plate(YELLOW),
    flat("M0 156H300V200H0Z", RED),
    stroke("M0 156H300", 3),
    circle(150, 164, 11, PAPER),
    cup(58, 4),
    cup(242, -4),
    gag(cup(150, 0), stroke("M140 146H160", 3.5, PAPER)),
    word(words.slice(0, 2).join(" "), 150, 48, 46, { fill: PAPER, under: INK }),
    word(words.slice(2).join(" "), 150, 91, 46, { fill: PAPER, under: INK }),
  ].join("");
}

export const LABELS: Record<GameId, (name: string) => string> = {
  truco,
  escoba,
  chinchon,
  conga,
  chancho,
  casita,
  canasta,
  poker,
  domino,
  palabras,
  generala,
  naval,
  solitario,
  mahjong,
  bolita,
};
