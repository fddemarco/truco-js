import "./chick.css";
import { hide, manner, showOff, stroll } from "../acts";
import type { Rig } from "../rigs";
import {
  cheeks,
  eyes,
  face,
  fine,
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

const DOWN = "#ffd84a";
const WING = "#f5c02f";

const foot = (x: number) => rod(`M${x} 158V177M${x} 177l-10 3M${x} 177l10 3`, "#f08a24", 4);
const body = `
  <g class="wing l">${shape("M96 114C78 116 66 132 68 150C84 152 100 144 108 128Z", WING)}</g>
  <g class="wing r">${shape("M204 114C222 116 234 132 232 150C216 152 200 144 192 128Z", WING)}</g>
  ${shape("M150 58C192 58 214 86 214 118C214 150 188 168 150 168S86 150 86 118C86 86 108 58 150 58Z", DOWN)}
  <path d="M108 142C120 160 180 160 192 142C186 156 170 163 150 163S114 156 108 142Z" fill="${WING}"/>
  ${line("M134 148q4 5 8 0M150 154q4 5 8 0M160 144q4 5 8 0", "#e0a51f", 3)}
  ${face(eyes({ x: 150, y: 108 }, 26, 9.5) + cheeks(150, 126, 44, "#f2836b"))}
  ${snout(fine("M137 120Q150 112 163 120Q158 134 150 135Q142 134 137 120Z", "#f08a24") + line("M139 122Q150 127 161 122", "#1d120b", 2.4))}
  <g class="shell">${shape("M88 88C90 44 118 18 150 18S210 44 212 88L198 76L186 92L172 78L158 94L144 78L130 92L116 78L102 92Z", "#fff6e4")}
    ${line("M108 58C114 44 124 36 136 32", "#fff", 6)}<path d="M176 42l7 9M190 58l4 7M160 34l5 3" stroke="#d9c39a" stroke-width="4"/></g>`;

const drawing = `
  ${pose("sit", `${shadow(150, 52)}${foot(130)}${foot(170)}<g class="hop"><g class="breath">${tilts(150, 176, body)}</g></g>${zzz(214, 60)}`)}
  ${pose("walk", `${shadow(150, 52)}${leg(130, 150, 0, foot(130))}${leg(170, 150, 1, foot(170))}<g class="waddle"><g class="bob">${body}</g></g>`)}`;

export default {
  id: "chick",
  name: { es: "Pío", en: "Pío" },
  draw: () => drawing,
  head: { x: 150, half: 66, eyes: 120 },
  paw: paw(WING),
  manner: manner({ speed: 0.9, acts: [hide, showOff, stroll] }),
} satisfies Rig;
