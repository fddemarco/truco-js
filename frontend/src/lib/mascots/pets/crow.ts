import "./crow.css";
import { hide, manner, showOff, stroll } from "../acts";
import { MATCH } from "../drawing";
import type { Rig } from "../rigs";
import { face, INK, leg, line, paw, pose, rod, shadow, shape, snout, tilts, zzz } from "../kit";

const BLACK = "#262632";
const NIGHT = "#0c0b12";
const SHEEN = "#4a4b61";
const EDGE = `stroke="${NIGHT}" stroke-width="4"`;
const RED = "#a3202f";

const foot = (x: number) => rod(`M${x} 158V176M${x} 177l-11 3M${x} 177l12 3`, "#77788a", 4, NIGHT);
const hat = `<g class="hat">
  ${shape("M96 60C112 48 204 42 226 52C234 58 226 64 216 66C182 58 136 62 108 72C98 72 90 66 96 60Z", "#5b5d66", EDGE)}
  ${shape("M118 56C114 30 124 12 142 14C150 6 166 4 174 12C192 10 202 26 202 50C174 46 144 48 118 56Z", "#6f717c", EDGE)}
  ${shape("M117 56C116 48 116 44 117 40C144 32 176 30 201 36C202 40 202 46 202 50C174 46 144 48 117 56Z", RED, `stroke="${NIGHT}" stroke-width="3"`)}</g>`;
const beak = `<g class="held"><g transform="translate(224 118) rotate(76)">${MATCH}</g></g>
  ${shape("M158 96C168 88 184 88 194 96C206 100 222 106 236 120C214 122 182 122 164 112C156 108 154 100 158 96Z", "#8b8c9c", EDGE)}${line("M166 107C186 113 208 114 230 119", NIGHT, 3)}`;
const eyes = `<g class="open"><g class="eye" style="transform-origin:0 82px"><circle cx="150" cy="82" r="12" fill="#f6f1df" stroke="${NIGHT}" stroke-width="2.500"/><circle cx="190" cy="82" r="11" fill="#f6f1df" stroke="${NIGHT}" stroke-width="2.500"/><g class="dart"><g class="look"><circle cx="152" cy="83" r="6" fill="${INK}"/><circle cx="191" cy="83" r="6" fill="${INK}"/><circle cx="154" cy="80.500" r="2.200" fill="#fff"/><circle cx="193" cy="80.500" r="2.200" fill="#fff"/></g></g></g></g>
  <g class="shut">${line("M141 82q9 8 18 0M182 82q8 8 17 0", "#a5a6bd", 3.6)}</g><g class="joy">${line("M141 86q9-12 18 0M182 86q8-12 17 0", "#d9daec", 4)}</g>`;
const body = `
  ${shape("M94 138L50 166L70 170L62 182L106 168Z", BLACK, EDGE)}
  ${shape("M156 44C190 44 208 66 208 92C208 136 190 164 152 166C112 168 90 150 94 122C98 98 118 92 120 78C122 58 134 44 156 44Z", BLACK, EDGE)}
  ${line("M196 74C202 90 202 104 198 116", SHEEN, 5)}
  <g class="wing">${shape("M98 114C106 100 126 102 136 116C144 134 138 152 120 164C102 158 92 138 98 114Z", "#33334a", EDGE)}${line("M106 122C112 134 114 144 114 152M120 116C126 130 128 140 126 150", SHEEN, 4)}</g>`;
const head = `<g class="nod">${face(eyes)}${snout(beak)}${hat}</g>`;
const all = body + tilts(160, 118, head);

const drawing = `
  ${pose("sit", `${shadow(150, 54)}${foot(136)}${foot(168)}<g class="hop"><g class="breath">${all}</g></g>${zzz(228, 44, "#c4b2e0")}`)}
  ${pose("walk", `${shadow(150, 54)}${leg(136, 158, 0, foot(136))}${leg(168, 158, 1, foot(168))}<g class="waddle"><g class="bob">${body}<g class="strut">${head}</g></g></g>`)}`;

export default {
  id: "crow",
  name: { es: "Tizne", en: "Tizne" },
  draw: () => drawing,
  head: { x: 166, half: 72, eyes: 96 },
  paw: paw("#77788a", NIGHT),
  manner: manner({ speed: 0.5, acts: [hide, showOff, stroll] }),
} satisfies Rig;
