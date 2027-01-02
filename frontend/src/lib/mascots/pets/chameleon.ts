import "./chameleon.css";
import { hide, manner, showOff, stroll } from "../acts";
import { keyframes, limb, type Limb } from "../gait";
import type { Rig } from "../rigs";
import { cheeks, INK, line, paw, pose, rod, shadow, shape, tilts, zzz } from "../kit";

const SKIN = "#5cc27a";
const DARK = "#3b955b";
const LIGHT = "#b6eda0";

const tail = `<g class="tail">${rod("M74 142C40 146 20 126 26 104C32 84 60 84 62 102C63 114 48 116 46 107", SKIN, 11)}</g>`;
const foot = (x: number, colour: string) =>
  rod(`M${x} 148C${x - 6} 158 ${x - 4} 166 ${x} 172`, colour, 11) +
  rod(`M${x - 8} 176H${x + 12}`, colour, 7);
const LEG: Limb = {
  name: "chameleon-leg",
  hip: { x: 82, y: 146 },
  bones: [14, 14, 4],
  knee: 1,
  sole: 4,
  ahead: 2,
  reach: 14,
  duty: 0.68,
  lift: 8,
  phase: 0,
  ankle: [[0, 0]],
  toes: [
    [0, -14],
    [0.08, 0],
    [0.6, 0],
    [0.76, 24],
    [0.92, -16],
  ],
};
/** Its hands are pincers: two toes to each side. */
const stepping = (x: number, beat: 0 | 1, colour: string) =>
  [INK, colour]
    .map((c) => {
      const more = c === INK ? 7 : 0;
      const bone = line("M0 0V14", c, 11 + more);
      return limb(LEG, beat, [bone, bone, "", line("M-8 0H12", c, 7 + more)], x);
    })
    .join("");
const body = `${shape("M62 142C58 108 88 82 124 84C156 82 184 96 186 126C186 150 160 160 124 160C92 160 66 158 62 142Z", SKIN)}
  <path d="M82 148C104 158 152 158 174 142C164 156 146 158 124 158S92 156 82 148Z" fill="${LIGHT}"/>
  ${line("M78 100l-4-9M94 91l-3-10M112 86l-1-10M130 85l1-10M148 87l3-10", DARK, 6)}
  ${line("M96 108C92 120 94 132 98 140M118 104C114 118 116 132 120 142M140 106C138 118 140 130 144 138", LIGHT, 6)}`;
const lean = (drawing: string) => tilts(180, 138, drawing);
const head = lean(`<g class="nod">
  <g class="tongue">${line("M246 126H300", INK, 11)}${line("M246 126H300", "#ee6f80", 6)}<circle cx="302" cy="126" r="9" fill="#ee6f80" class="fine"/></g>
  ${shape("M166 124C162 96 168 62 188 46C204 56 226 76 246 96C262 110 262 126 250 134C230 146 180 150 166 124Z", SKIN)}
  ${line("M182 62C178 78 176 92 178 104", LIGHT, 5)}
  ${line("M204 128Q230 136 252 124", INK, 3.6)}${line("M250 110h.1", INK, 4)}
  <circle cx="214" cy="98" r="21" fill="${DARK}" class="edge"/>
  <g class="open"><g class="turret"><g class="eye" style="transform-origin:214px 98px"><g class="look"><circle cx="216" cy="98" r="11" fill="#fff" class="fine"/><circle cx="218" cy="98" r="6" fill="${INK}"/><circle cx="220" cy="95.500" r="2.200" fill="#fff"/></g></g></g></g>
  <g class="shut">${line("M204 98q10 9 20 0", INK, 4)}</g><g class="joy">${line("M204 102q10-12 20 0", INK, 4.4)}</g>
  ${cheeks(196, 122, 0)}</g>`);
/** Not of its skin: it keeps its colours. */
const party = lean(
  `<g class="nod"><g transform="translate(190 50) rotate(-12)">${shape("M-16 4L1-42L18 4Q1 11-16 4Z", "#7a4fd0")}${line("M-9-8L11-2M-4-23L7-19", "#ffd23f", 5)}<circle cx="1" cy="-43" r="8" fill="#ff5d8f" class="fine"/></g></g>`,
);

const drawing = `
  ${pose("sit", `${shadow(138, 84)}<g class="hop"><g class="skin">${tail}${foot(100, DARK)}${foot(168, DARK)}<g class="breath">${body}</g>${foot(84, SKIN)}${foot(150, SKIN)}${head}</g>${party}</g>${zzz(248, 58, "#c4b2e0")}`)}
  ${pose("walk", `${shadow(138, 84)}<style>${keyframes(LEG, 0)}</style><g class="skin">${stepping(100, 1, DARK)}${stepping(168, 0, DARK)}<g class="bob"><g class="rock">${tail}${body}</g></g>${stepping(80, 0, SKIN)}${stepping(148, 1, SKIN)}</g><g class="bob"><g class="rock">${head}${party}</g></g>`)}`;

export default {
  id: "chameleon",
  name: { es: "Neón", en: "Neon" },
  draw: () => drawing,
  head: { x: 208, half: 56, eyes: 114 },
  paw: paw(SKIN),
  manner: manner({ speed: 0.3, acts: [hide, showOff, stroll] }),
} satisfies Rig;
