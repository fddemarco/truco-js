import "./rooster.css";
import { hide, manner, showOff, stroll } from "../acts";
import type { Rig } from "../rigs";
import {
  eyes,
  face,
  fine,
  INK,
  leg,
  line,
  paw,
  pose,
  rod,
  shadow,
  shape,
  snout,
  tilts,
  zzz,
} from "../kit";

const RED = "#d8392b";
const COAT = "#c9702c";

const foot = (x: number) =>
  rod(`M${x} 154V176M${x} 176l-12 4M${x} 176l12 4M${x} 176l-10-3`, "#f0a52a", 4);
/** A long curved feather of the tail. */
const plume = (d: string, colour: string) => rod(d, colour, 13);
const tail = `<g class="tail">
  ${plume("M104 128C70 124 48 104 44 70", "#1f6a5c")}${plume("M104 122C78 110 62 86 66 50", "#2f8f78")}
  ${plume("M106 116C92 98 84 76 96 42", "#1f4f7a")}${plume("M102 134C74 138 48 130 32 104", "#17463e")}</g>`;
const head = `<g class="neck">
  ${shape("M164 134C160 104 164 76 172 62C186 44 214 48 220 70C224 92 218 122 210 140C196 150 176 148 164 134Z", "#f2b53c")}
  ${line("M178 122l-3 12M190 128l-1 12M202 124l2 12M182 104l-3 10M200 106l2 10", "#c97f1f", 4)}
  <g class="crest">${shape("M172 58C160 44 166 26 178 32C178 14 196 10 200 26C210 14 226 24 220 40C228 44 226 56 218 60C204 52 188 50 172 58Z", RED)}</g>
  ${face(eyes({ x: 198, y: 72 }, 13, 7))}
  <g class="snout">  <g class="wattle">${fine("M196 98C190 104 190 118 198 120C206 118 206 104 202 98Z", RED)}</g>
  <g class="beak-low">${fine("M194 92C204 100 218 100 226 94C218 88 204 86 194 92Z", "#d98a1c")}</g>
  ${fine("M192 88C196 78 212 78 234 92C218 96 202 98 192 92Z", "#ffc83d")}</g></g>`;
const body = `${shape("M84 128C84 104 108 98 134 108C158 116 176 104 194 108C210 126 200 164 152 166C108 168 86 152 84 128Z", COAT)}
  <g class="wing">${shape("M104 122C122 112 150 118 158 132C152 150 124 156 108 146C100 140 98 128 104 122Z", "#8e3f1c")}${line("M118 130C128 128 138 130 144 136M118 140C126 140 132 142 138 144", "#c9702c", 4)}</g>`;
/** The neckerchief, tied in front. */
const scarf = `<g class="scarf">${fine("M196 142C206 146 214 156 212 166C202 164 194 154 192 146Z", "#fffaf0")}${fine("M188 144C188 154 182 164 172 166C170 156 178 146 186 142Z", "#fffaf0")}${shape("M160 126C176 138 200 138 214 126C216 134 214 140 210 144C196 152 176 152 162 142C158 138 158 132 160 126Z", "#fffaf0")}</g>`;
const notes = `<g class="notes">${[
  [252, 60],
  [270, 34],
]
  .map(
    ([x, y], i) =>
      `<g transform="translate(${x} ${y})"><g class="note" style="--i:${i}"><path d="M0 0V-20L12-24V-5" stroke="${INK}" stroke-width="3.500"/><ellipse cx="-4" cy="1" rx="5.500" ry="4.200" fill="${INK}"/><ellipse cx="8" cy="-4" rx="5.500" ry="4.200" fill="${INK}"/></g></g>`,
  )
  .join("")}</g>`;

const drawing = `
  ${pose("sit", `${shadow(150, 60)}${foot(136)}${foot(164)}<g class="hop"><g class="breath">${tail}${body}${tilts(188, 140, head)}${scarf}</g></g>${notes}${zzz(232, 52)}`)}
  ${pose("walk", `${shadow(150, 60)}${leg(136, 150, 0, foot(136))}${leg(166, 150, 1, foot(166))}<g class="bob">${tail}${body}<g class="strut">${head}${scarf}</g></g>`)}`;

export default {
  id: "rooster",
  name: { es: "Compadre", en: "Compadre" },
  draw: () => drawing,
  head: { x: 198, half: 38, eyes: 84 },
  paw: paw("#f0a52a"),
  manner: manner({ speed: 0.5, acts: [hide, showOff, stroll] }),
} satisfies Rig;
