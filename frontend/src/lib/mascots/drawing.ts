/**
 * The mascots as SVG rigs: flat colour, an ink outline, feet on y = 180 of a 300 x 200 box, facing
 * right. Every pose is in the drawing; `data-pose` and `data-mood` on the svg say what
 * shows (mascots.css). Strings, drawn by Mascot.svelte with `{@html}`: nothing in them comes from
 * outside.
 */
import { boxArt } from "./boxes";
import { CAT_FUR, DOG_FUR, HAT } from "./coats";
import type { Thing } from "./visits";

const INK = "#1d120b";
const f1 = (n: number) => n.toFixed(1);

/** An ellipse of fur, for the dog: n tufts, `out` long, falling to the floor. */
function fluff(cx: number, cy: number, rx: number, ry: number, n: number, out: number, seed = 1) {
  const at = (a: number, k: number) =>
    `${f1(cx + (rx + k) * Math.cos(a))} ${f1(cy + (ry + k) * Math.sin(a))}`;
  const step = (Math.PI * 2) / n;
  let d = `M${at(0, 0)}`;
  for (let i = 0; i < n; i++) {
    const a = i * step,
      b = a + step,
      long = out * (0.75 + 0.5 * Math.abs(Math.sin(i * 12.9898 * seed)));
    // A lock lies over the next one down: its point is at its lower end.
    if (Math.cos(a + step / 2) > 0)
      d += `Q${at(a + step * 0.5, long * 1.1)} ${at(b + step * 0.16, long)}L${at(b, 0)}`;
    else d += `L${at(a - step * 0.16, long)}Q${at(b - step * 0.5, long * 1.1)} ${at(b, 0)}`;
  }
  return d + "Z";
}
/** A small woolly ellipse, for popcorn. */
function wool(cx: number, cy: number, rx: number, ry: number, n: number, turn = 0) {
  const p = Array.from({ length: n }, (_, i) => {
    const a = ((i + turn) / n) * Math.PI * 2;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
  const arcs = p.map((_, i) => {
    const [a, b] = [p[i], p[(i + 1) % n]];
    const r = f1(Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.56);
    return `A${r} ${r} 0 0 1 ${f1(b[0])} ${f1(b[1])}`;
  });
  return `M${f1(p[0][0])} ${f1(p[0][1])}${arcs.join("")}Z`;
}
const line = (d: string, w: number, colour: string) =>
  `<path d="${d}" stroke="${INK}" stroke-width="${w + 7}"/><path d="${d}" stroke="${colour}" stroke-width="${w}"/>`;

/* ---------- The cat ---------- */

const {
  coat: COAT,
  sheen: SHEEN,
  rim: MOON,
  outline: NIGHT,
  far: FAR,
  muzzle: MUZZLE,
  eyes,
} = CAT_FUR;
/** Several shapes as one silhouette (d, line width or 0 when filled): moonlight, outline, then coat. */
const one = (...shapes: [d: string, width?: number][]) => {
  const all = (colour: string, more: number, move = false) =>
    shapes
      .map(
        ([d, w = 0]) =>
          `<path d="${d}" stroke="${colour}" stroke-width="${w + more}" ${move ? 'transform="translate(-1.8 -2)"' : ""}/>`,
      )
      .join("");
  return (
    all(MOON, 4.6, true) +
    all(NIGHT, 4.6) +
    shapes
      .map(
        ([d, w = 0]) =>
          `<path d="${d}" ${w ? `stroke="${COAT}" stroke-width="${w}"` : `fill="${COAT}"`}/>`,
      )
      .join("")
  );
};
const inner = (d: string, w = 2.4) => `<path d="${d}" stroke="${NIGHT}" stroke-width="${w}"/>`;
const sheen = (d: string, w = 4) => `<path d="${d}" stroke="${SHEEN}" stroke-width="${w}"/>`;

/** Which side: -1 the left one, 1 the right one. */
type Side = -1 | 1;

const catEye = (s: Side) => `
  <g class="eye" style="transform-origin:${s * 15}px 0">
    <ellipse class="glow" cx="${s * 15}" cy="0" rx="16" ry="13" fill="url(#cat-eye-glow)"/>
    <path d="M${s * 25} -4.500Q${s * 18} -10.5 ${s * 10} -6Q${s * 5} -2 ${s * 6} 3.500Q${s * 12} 8.5 ${s * 19} 5.500Q${s * 24} 2 ${s * 25} -4.500Z" fill="url(#cat-iris)" stroke="${NIGHT}" stroke-width="2.4"/>
    <g class="look"><ellipse class="pupil" cx="${s * 15}" cy="-.5" rx="2.3" ry="6" fill="${NIGHT}" style="transform-origin:${s * 15}px 0"/><circle cx="${s * 15 + 3.2}" cy="-3.5" r="1.5" fill="#fff"/></g>
    <path d="M${s * 28} -7.500Q${s * 17} -12 ${s * 5} -4" stroke="${NIGHT}" stroke-width="3.4"/>
  </g>`;
const catShut = (s: Side, c: string) =>
  `<g class="shut ${c}"><path d="M${s * 25} -3Q${s * 15} 6 ${s * 6} 2.5" stroke="#8f8ab0" stroke-width="2.4"/></g>`;

const earShape = (s: Side) =>
  `M${s * 31} -3C${s * 34} -22 ${s * 35} -40 ${s * 31} -54C${s * 20} -45 ${s * 11} -35 ${s * 6} -24Z`;
const catEar = (s: Side, c: string) =>
  `<g class="ear ${c}" style="transform-origin:${s * 20}px -18px">${one([earShape(s)])}<path d="M${s * 27.5} -17C${s * 29.5} -28 ${s * 29.5} -38 ${s * 28} -45C${s * 21} -38 ${s * 15.5} -32 ${s * 12} -26C${s * 19} -25 ${s * 24} -22 ${s * 27.5} -17Z" fill="#8a615f"/><path d="M${s * 13} -25L${s * 21} -34M${s * 17} -23L${s * 25} -33" stroke="${COAT}" stroke-width="2.4"/></g>`;
const catHead = `
  ${catEar(-1, "l")}${catEar(1, "r")}
  ${one(["M0-27C15-29 27-21 30.5-7C32.5 4 27 12 20 18C17 27 9 31.5 0 31.500S-17 27-20 18C-27 12-32.5 4-30.5-7C-27-21-15-29 0-27Z"])}
  <path d="M0-20V-10M-6-19l1.5 7M6-19l-1.5 7M-24 9q3 4 7 5M24 9q-3 4-7 5" stroke="${SHEEN}" stroke-width="2.4"/>
  <path d="M-3.5-5L-5 11M3.5-5L5 11" stroke="${SHEEN}" stroke-width="2"/>
  <ellipse cx="-7" cy="20" rx="8.5" ry="6" fill="${MUZZLE}"/><ellipse cx="7" cy="20" rx="8.5" ry="6" fill="${MUZZLE}"/>
  <g class="open">${catEye(-1)}${catEye(1)}</g>${catShut(-1, "l")}${catShut(1, "r")}
  <path d="M-5.5 11.500Q0 9.5 5.5 11.500Q4 16.5 0 17.500Q-4 16.5-5.5 11.500Z" fill="#5a4a5c"/><path d="M-3 12.200Q0 11 3 12.2" stroke="#8b7a90" stroke-width="1.3"/>
  <path class="mouth" d="M0 17.500V21M0 21Q-5 25.5-12 22M0 21Q5 25.5 12 22" stroke="${NIGHT}" stroke-width="2.2"/>
  <g class="fangs"><path d="M-12 20Q0 15.5 12 20Q12 35 0 36T-12 20Z" fill="#5e0f1c" stroke="${NIGHT}" stroke-width="2"/><path d="M-9 19.500l2.5 9 3-10M9 19.500l-2.5 9-3-10" fill="#fff"/><path d="M-4.5 33.500l1.5-4 1.5 4.500M4.5 33.500l-1.5-4-1.5 4.5" fill="#fff"/></g>
  <path d="M-13 18Q-32 11-50 13M-13 20.500Q-32 18-50 23M-12 23Q-28 25-42 34M13 18Q32 11 50 13M13 20.500Q32 18 50 23M12 23Q28 25 42 34" stroke="#dfe2f5" stroke-width="1.1" opacity=".85"/>${HAT}`;

/** A slim leg, from the hip or the shoulder, that swings as she walks. */
const paw = (x: number, y: number, d: string, thigh: string, beat: 0 | 1, far = false) =>
  `<g class="leg beat-${beat}" style="transform-origin:${x}px ${y}px"><g transform="translate(${x} ${y})">${far ? one([d, 9]).replaceAll(COAT, FAR).replaceAll(MOON, NIGHT) : one([d, 9], [thigh, 17])}</g></g>`;
const HIND = "M0 0C2 14-9 18-8 28C-6 36-1 38-2 53H5";
const HAUNCH = "M0 0L-3 14";
const FORE = "M0 0C3 18 2 32 0 53H7";
const SHOULDER = "M0-4L2 10";

/** The game's matchbox, held by its edge. */
const carried = (game: string) => `<g class="carried">${boxArt(game, -39, 0, "top")}</g>`;

/** Nocturna. `game`: whose matchbox she brings, at a table. */
export const cat = (game?: string): string => `
  <defs><radialGradient id="cat-pool"><stop offset="0" stop-color="#aab6ee" stop-opacity=".3"/><stop offset=".55" stop-color="#8f9ddc" stop-opacity=".12"/><stop offset="1" stop-color="#8f9ddc" stop-opacity="0"/></radialGradient>
  <radialGradient id="cat-dark"><stop offset="0" stop-color="#030205"/><stop offset=".6" stop-color="#030205" stop-opacity=".9"/><stop offset="1" stop-color="#030205" stop-opacity="0"/></radialGradient>
  <radialGradient id="cat-eye-glow"><stop offset="0" stop-color="#b4f25a" stop-opacity=".45"/><stop offset="1" stop-color="#b4f25a" stop-opacity="0"/></radialGradient>
  <linearGradient id="cat-iris" x1="0" y1="0" x2="0" y2="1">${eyes.map((c, i) => `<stop offset="${[0, 0.6, 1][i]}" stop-color="${c}"/>`).join("")}</linearGradient></defs>
  <ellipse class="pool" cx="140" cy="130" rx="170" ry="100" fill="url(#cat-pool)"/>
  <g class="pose lie"><g transform="translate(-24 0)">
    <ellipse cx="124" cy="181" rx="106" ry="7" fill="rgb(0 0 0/.45)"/>
    <g class="awake-tail"><g class="swish low">${one(["M46 170C18 176 6 160 10 144C13 132 24 134 24 142", 8])}</g></g>
    <g class="breath">
      ${one(["M32 180C18 160 30 134 60 128C82 124 98 136 120 134C142 131 158 114 180 124C198 134 202 162 196 180Z"])}
      ${sheen("M48 146C54 138 64 135 74 136M150 132C160 125 170 125 178 130")}
      ${inner("M46 178C42 156 58 144 78 149C96 154 104 168 98 179")}${inner("M158 138C148 150 148 164 156 176")}
    </g>
    ${one(["M168 175H214", 10])}
    <g class="asleep-tail">${one(["M40 172C62 188 112 184 142 178", 8])}</g>
    <g class="dish"><ellipse cx="246" cy="177" rx="32" ry="6" fill="#e9e6f2" stroke="${NIGHT}" stroke-width="2"/><g class="fish"><path d="M224 171Q240 160 258 171Q240 181 224 171ZM256 171l11-7v14z" fill="#8fb4c9" stroke="#33404f" stroke-width="2"/><circle cx="231" cy="170" r="1.6" fill="#111"/></g></g>
    <g class="throat">${one(["M176 142L206 118", 24])}<path d="M160 158L176 142" stroke="${COAT}" stroke-width="28"/></g>
    <g class="at"><g class="nod">${catHead}</g></g>
    <g class="zzz">${[0, 1, 2].map((i) => `<path style="--i:${i}" d="M0 0h11l-11 13h11" stroke="#cfd6ff" stroke-width="2.8"/>`).join("")}</g>
  </g></g>
  <g class="pose sit">
    <ellipse cx="144" cy="181" rx="58" ry="6" fill="rgb(0 0 0/.45)"/>
    ${one(["M188 62C196 82 192 108 184 130C180 146 181 158 182 165C191 169 189 179 180 179H122C102 179 95 168 100 152C101 134 105 118 114 105C125 90 140 90 148 62Z"])}
    ${sheen("M116 118C122 108 130 102 138 99M178 78C183 92 181 108 176 120", 5)}
    ${sheen("M160 84l4 9 4-8 4 9 4-8", 2.4)}
    ${inner("M160 114C164 134 158 154 158 176M174 136C171 150 171 162 170 176")}
    ${inner("M110 166C104 138 122 122 140 130C152 137 155 154 149 172")}
    ${inner("M176 172v6M166 172v6", 1.8)}
    <g class="swat">${one(["M174 112C186 126 196 140 206 162H214", 11])}</g>
    <g class="tip">${one(["M104 164C108 182 134 185 150 180C164 176 169 163 162 154", 10])}</g>
    <g transform="translate(168 48) rotate(-6) scale(.92)"><g class="nod">${catHead}</g></g>
  </g>
  <ellipse class="dark" cx="146" cy="104" rx="140" ry="112" fill="url(#cat-dark)"/>
  <g class="in-dark"><g transform="translate(168 48) rotate(-6) scale(.92)"><g class="open">${catEye(-1)}${catEye(1)}</g></g></g>
  <g class="pose walk">
    <ellipse cx="136" cy="181" rx="94" ry="6" fill="rgb(0 0 0/.45)"/>
    <g class="bob">
      ${paw(92, 120, HIND, HAUNCH, 1, true)}${paw(180, 122, FORE, SHOULDER, 0, true)}
      <g class="swish walk-tail">${one(["M70 106C46 108 44 82 30 70C18 60 6 70 10 82", 8])}</g>
      ${one(["M64 112C64 92 82 86 104 92C128 98 146 96 164 86C184 76 206 84 206 104C206 122 196 132 178 132C156 132 142 120 118 126C92 134 66 134 64 112Z"], ["M188 100C202 96 212 88 222 72", 24])}
      ${sheen("M80 102C96 98 118 106 136 106")}
      ${paw(80, 118, HIND, HAUNCH, 0)}${paw(190, 118, FORE, SHOULDER, 1)}
      <path d="M72 108Q86 96 94 118L88 126H74ZM182 104Q196 96 200 112L198 124H184Z" fill="${COAT}"/>
      <g class="lead"><g transform="translate(226 66)"><g class="nod">${catHead}</g></g><g transform="translate(230 90)">${game ? carried(game) : ""}</g></g>
    </g>
  </g>
`;

/* ---------- The dog: a ball of white fur ---------- */

const { coat: WHITE, outline: FUR, sheen: SHADE } = DOG_FUR;
const soft = `stroke="${FUR}" stroke-width="2.4"`;
const tick = (list: [x: number, y: number, k?: number][]) =>
  `<path d="${list.map(([x, y, k = 1]) => `M${x} ${y}q${2 * k} 6 ${7 * k} 8`).join("")}" stroke="${SHADE}" stroke-width="2.6"/>`;
const foot = (x: number, cls = "") =>
  `<g class="${cls}"><path d="M${x - 12} 178c-3-10 3-15 12-15s15 5 12 15q-12 5-24 0z" fill="${WHITE}" ${soft}/><path d="M${x - 4} 179v-5M${x + 4} 179v-5" stroke="${FUR}" stroke-width="2"/></g>`;
const dogEars = `
  <g class="ear l" style="transform-origin:-34px -36px"><path d="M-56-22Q-57-56-43-66Q-24-60-14-38Z" fill="${WHITE}" ${soft}/><path d="M-47-32Q-48-50-41-56Q-32-51-25-39Z" fill="#f7cfc6"/></g>
  <g class="ear r" style="transform-origin:34px -36px"><path d="M56-22Q57-56 43-66Q24-60 14-38Z" fill="${WHITE}" ${soft}/><path d="M47-32Q48-50 41-56Q32-51 25-39Z" fill="#f7cfc6"/></g>`;
const dogFace = `
  <g class="face">
    <ellipse class="cheek" cx="-34" cy="9" rx="10" ry="5.5" fill="#f39aa6"/><ellipse class="cheek" cx="34" cy="9" rx="10" ry="5.5" fill="#f39aa6"/>
    <path class="tongue" d="M-5.5 13h11v6a5.5 5.5 0 0 1-11 0z" fill="#ee6f80" stroke="${INK}" stroke-width="2"/>
    <g class="open"><g class="eye" style="transform-origin:0 -5px"><g class="look">
      <circle cx="-22" cy="-5" r="6.5" fill="${INK}"/><circle cx="22" cy="-5" r="6.5" fill="${INK}"/>
      <circle cx="-19.8" cy="-7.5" r="2.3" fill="#fff"/><circle cx="24.2" cy="-7.5" r="2.3" fill="#fff"/><circle class="wet" cx="-24" cy="-2.5" r="1.6" fill="#fff"/><circle class="wet" cx="20" cy="-2.5" r="1.6" fill="#fff"/></g></g></g>
    <g class="joy"><path d="M-29-3q7-9 14 0M15-3q7-9 14 0" stroke="${INK}" stroke-width="4"/></g>
    <g class="brows"><path d="M-30-14l11-5M30-14l-11-5" stroke="${INK}" stroke-width="3"/></g>
    <path d="M-6 2q6-3.5 12 0q0 6-6 7q-6-1-6-7z" fill="${INK}"/><ellipse cx="-2" cy="3" rx="2" ry="1.1" fill="#fff" opacity=".7"/>
    <path class="mouth" d="M0 8.500v2.500M0 11q-3 5-9 1M0 11q3 5 9 1" stroke="${INK}" stroke-width="2.6"/>
    <path class="frown" d="M-6 17q6-6 12 0" stroke="${INK}" stroke-width="2.6"/>${HAT}
  </g>`;
const plume = (x: number, y: number, turn: number) =>
  `<path d="${fluff(x, y, 19, 25, 14, 4.5, 2)}" fill="${WHITE}" ${soft} transform="rotate(${turn} ${x} ${y})"/>`;
const ball = `<g class="ball"><g class="roll"><circle r="13" fill="#d7e34a" ${soft}/><path d="M-11-5Q-2 0-5 12M11 5Q2 0 5-12" stroke="#fff" stroke-width="3"/></g></g>`;
const rope = `<g class="rope"><path d="M-46 14Q-24 26 0 20T46 16" stroke="${FUR}" stroke-width="14"/><path d="M-46 14Q-24 26 0 20T46 16" stroke="#4fb0c6" stroke-width="9"/><path d="M-36 14l4 9M-22 18l3 8M-8 17l3 8M10 15l3 8M24 13l3 8" stroke="#fff" stroke-width="3"/>
  ${[-1, 1].map((k) => `<path d="M${k * 53} 14l${k * 12}-6M${k * 53} 16l${k * 13} 4" stroke="${FUR}" stroke-width="8"/><path d="M${k * 53} 14l${k * 12}-6M${k * 53} 16l${k * 13} 4" stroke="#fff" stroke-width="4"/><circle cx="${k * 46}" cy="15" r="9" fill="#4fb0c6" ${soft}/>`).join("")}</g>`;
const heart = `<path d="M0 8C-14-2-9-13-1-8L0-7L1-8C9-13 14-2 0 8Z" fill="#e8503f" stroke="${FUR}" stroke-width="2"/>`;
const puffball = (rx: number, ry: number, seed: number) =>
  `<path d="${fluff(0, 0, rx, ry, 30, 5, seed)}" fill="${WHITE}" ${soft}/>`;

/** Pochoclo. */
export const dog: string = `
  <g class="pose sit">
    <ellipse cx="150" cy="181" rx="58" ry="6" fill="rgb(0 0 0/.32)"/>
    <g class="hop">
      <g class="tail wag" style="transform-origin:190px 140px">${plume(210, 120, 40)}</g>
      <g transform="translate(150 116)"><g class="tilt">${dogEars}${puffball(57, 52, 1)}
        ${tick([
          [-40, 26],
          [-24, 38],
          [-47, 8],
          [40, 26, -1],
          [24, 38, -1],
          [47, 8, -1],
          [-6, 42],
          [-14, -40],
          [12, -42, -1],
        ])}<g class="look-at" transform="translate(0 -8)">${dogFace}</g></g></g>
      ${foot(128)}${foot(172, "paw")}
    </g>
    <g class="hearts">${[
      [84, 52],
      [218, 40],
      [112, 22],
    ]
      .map(
        ([x, y], i) =>
          `<g transform="translate(${x} ${y})"><g class="heart" style="--i:${i}">${heart}</g></g>`,
      )
      .join("")}</g>
  </g>
  <g class="pose walk">
    <ellipse cx="150" cy="181" rx="62" ry="6" fill="rgb(0 0 0/.32)"/>
    <g class="bob">
      ${[
        [118, 1],
        [174, 0],
      ]
        .map(
          ([x, b]) =>
            `<g class="leg beat-${b}" style="transform-origin:${x}px 150px"><path d="M${x} 150V173h6" stroke="${FUR}" stroke-width="18"/><path d="M${x} 150V173h6" stroke="${SHADE}" stroke-width="13"/></g>`,
        )
        .join("")}
      <g class="tail wag" style="transform-origin:104px 108px">${plume(90, 84, -28)}</g>
      ${[
        [130, 0],
        [186, 1],
      ]
        .map(
          ([x, b]) =>
            `<g class="leg beat-${b}" style="transform-origin:${x}px 150px"><path d="M${x} 150V173h6" stroke="${FUR}" stroke-width="18"/><path d="M${x} 150V173h6" stroke="${WHITE}" stroke-width="13"/></g>`,
        )
        .join("")}
      <g transform="translate(152 114)"><g class="tilt"><g transform="translate(12 0)">${dogEars}</g>${puffball(58, 48, 1.3)}
        ${tick([
          [-44, 10],
          [-34, 26],
          [-20, -20],
          [-36, -12],
          [-16, 34],
          [4, 40],
        ])}<g class="look-at" transform="translate(12 -4)">${dogFace}</g></g></g>
    </g>
  </g>
  <g class="pose bow">
    <ellipse cx="146" cy="181" rx="74" ry="6" fill="rgb(0 0 0/.32)"/>
    <g class="wiggle">
      <path d="M112 146V173h5" stroke="${FUR}" stroke-width="18"/><path d="M112 146V173h5" stroke="${WHITE}" stroke-width="13"/>
      <g class="tail wag" style="transform-origin:98px 96px">${plume(84, 72, -24)}</g>
      <g transform="translate(146 122) rotate(13)"><g class="tilt"><g transform="translate(12 0)">${dogEars}</g>${puffball(57, 47, 1.3)}
        ${tick([
          [-44, 10],
          [-34, 26],
          [-20, -20],
          [-36, -12],
          [-16, 34],
        ])}<g class="look-at" transform="translate(12 0)">${dogFace}${rope}</g></g></g>
      ${line("M174 174H200", 12, WHITE).replace(INK, FUR)}
    </g>
    <g class="ball-at" transform="translate(252 166)">${ball}</g>
  </g>
`;

/* ---------- What they leave on the floor: in the mascots' own units ---------- */

const corn = (x: number, y: number, t: number) =>
  `<g transform="translate(${x} ${y}) rotate(${t})"><path d="${wool(0, 0, 6, 5, 5, 0.2)}" fill="#fff6dc" class="fine"/><path d="M-2 1q2 2 4 0" stroke="#e9b44c" stroke-width="3"/></g>`;
/** Each drawn round 0 0. */
export const left = (what: Thing, game: string): string =>
  what === "box"
    ? `<ellipse cx="0" cy="1" rx="40" ry="5" fill="rgb(0 0 0/.45)"/>${boxArt(game, -39, -66, "bottom")}`
    : THINGS[what];

/** A match lying down, its middle on 0 0. */
export const MATCH = `<path d="M-34 0H26" stroke="${INK}" stroke-width="13"/><path d="M-34 0H26" stroke="#f6dfa8" stroke-width="7.500"/><ellipse cx="32" cy="0" rx="10" ry="7.500" fill="#d8392b" class="fine"/>`;

const THINGS: Record<Exclude<Thing, "box">, string> = {
  ball,
  rope: rope.replace('class="rope"', 'transform="rotate(-6) translate(0 -16)"'),
  corn: [
    [-62, 2, 10],
    [-38, 9, 80],
    [-14, -1, 200],
    [12, 8, 130],
    [30, 0, 40],
    [58, 7, 260],
  ]
    .map(([x, y, t]) => corn(x, y, t))
    .join(""),
  bone: `<g transform="rotate(10)">${line("M-20 0H18", 4, "#fff3df")}${[-10, 0, 10].map((x) => line(`M${x}-9L${x + 3} 0L${x} 9`, 3.5, "#fff3df")).join("")}<path d="M-20 0l-13-9v18z" fill="#fff3df" class="edge"/><path d="M18-10q18 1 18 10t-18 10z" fill="#fff3df" class="edge"/><circle cx="26" cy="-2" r="2.4" fill="${INK}"/></g>`,
};
