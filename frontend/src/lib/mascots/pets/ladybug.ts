import "./ladybug.css";
import { hide, manner, showOff, stroll } from "../acts";
import type { Rig } from "../rigs";
import { cheeks, INK, line, paw, pose, rod, shadow, shape, snout, tilts, zzz } from "../kit";

const RED = "#e2402f";
const BLACK = "#2a2028";

const feet = line("M96 160l-8 18M126 164l-3 15M156 164l3 15", INK, 8);
const spots = (list: [x: number, y: number, r: number][]) =>
  list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${BLACK}"/>`).join("");
/** Its wings, under the shell: only when it flies. */
const wings = `<g class="wings"><g class="beat">${shape("M122 92C92 70 54 58 30 72C36 98 78 116 122 108Z", "rgb(235 246 255 / .85)", 'class="fine"')}</g><g class="beat late">${shape("M130 92C112 60 84 34 58 38C54 66 92 100 130 106Z", "rgb(235 246 255 / .85)", 'class="fine"')}</g></g>`;
const head = `<g class="nod">${tilts(
  208,
  146,
  `
  <g class="ears">${rod("M196 78C196 62 188 54 178 52", BLACK, 1)}${rod("M220 78C224 62 232 56 242 56", BLACK, 1)}
  <circle cx="177" cy="52" r="6" fill="${BLACK}" class="fine"/><circle cx="243" cy="56" r="6" fill="${BLACK}" class="fine"/></g>
  ${shape("M170 118C168 90 184 74 208 74S248 92 246 118C244 142 230 154 208 154S172 142 170 118Z", BLACK)}
  <g class="face"><ellipse cx="208" cy="122" rx="31" ry="25" fill="#f4d3a4"/>
  <g class="open"><g class="eye" style="transform-origin:0 116px"><g class="dart"><g class="look"><circle cx="194" cy="116" r="7.500" fill="${INK}"/><circle cx="222" cy="116" r="7.500" fill="${INK}"/><circle cx="196.600" cy="113" r="2.700" fill="#fff"/><circle cx="224.600" cy="113" r="2.700" fill="#fff"/></g></g></g></g>
  <g class="shut">${line("M188 116q6 5 12 0M216 116q6 5 12 0", INK, 3.6)}</g><g class="joy">${line("M188 118q6-8 12 0M216 118q6-8 12 0", INK, 4)}</g>
  ${cheeks(208, 128, 23)}</g>${snout(line("M200 130Q208 138 216 130", INK, 3.4))}
  <g transform="translate(206 76) rotate(8)">${line("M0 0C0-8 2-12 4-16", "#3f7a2e", 4)}${[0, 90, 180, 270].map((a) => `<path d="M0 0C-12-4-13-17-5-17C-2-17 0-14 0-12C0-14 2-17 5-17C13-17 12-4 0 0Z" fill="#5fae45" class="fine" transform="translate(5 -20) rotate(${a + 45})"/>`).join("")}</g>`,
)}</g>`;
const half = `${shape("M52 152C46 100 84 66 128 66S196 100 190 152C152 166 88 166 52 152Z", RED)}
  ${line("M78 96C88 84 98 78 110 76", "#ff8a78", 6)}`;
const shell = `<g class="shell">${half}${spots([
  [86, 124, 11],
  [118, 100, 9],
  [150, 134, 11],
  [112, 144, 8],
  [158, 98, 8],
])}</g>`;
const all = `${feet}${wings}${shell}${head}`;

const drawing = `
  ${pose("sit", `${shadow(140, 84)}<g class="hop"><g class="breath">${all}</g></g>${zzz(250, 74)}`)}
  ${pose("walk", `${shadow(140, 58)}<g class="flight">${all}</g>`)}`;

export default {
  id: "ladybug",
  name: { es: "Suerte", en: "Luck" },
  draw: () => drawing,
  head: { x: 208, half: 44, eyes: 128 },
  paw: paw(BLACK),
  manner: manner({ speed: 0.85, acts: [hide, showOff, stroll] }),
} satisfies Rig;
