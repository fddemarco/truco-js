import "./armadillo.css";
import { hide, manner, showOff, stroll } from "../acts";
import type { Rig } from "../rigs";
import { cheeks, eyes, face, INK, line, paw, pose, rod, shadow, shape, tilts, zzz } from "../kit";

const PLATE = "#b98d77";
const DARK = "#8a6353";
const LIGHT = "#d9b39c";
const SKIN = "#efc9b0";

const foot = (x: number, colour = SKIN) =>
  shape(`M${x - 14} 180c-4-12 3-20 14-20s18 8 14 20z`, colour) +
  line(`M${x - 5} 179v-5M${x + 4} 179v-5`, INK, 2.4);
const hat = `<g class="hat">${shape("M-42 2C-36 12 36 12 42 2C36-8 22-2 18-6H-18C-22-2-36-8-42 2Z", "#a65f2b")}${shape("M-20-3C-22-24-14-32-6-28Q0-24 6-28C14-32 22-24 20-3Q0 3-20-3Z", "#bd7236")}${line("M-20-6Q0 0 20-6", "#5a2f12", 5)}</g>`;
const head = `<g class="nod">${tilts(
  206,
  136,
  `
  <g class="ears"><g class="ear l" style="transform-origin:200px 86px">${shape("M192 88C178 66 180 44 192 38C206 46 210 68 206 86Z", SKIN)}</g>
  <g class="ear r" style="transform-origin:228px 84px">${shape("M220 86C220 62 230 44 242 42C250 54 246 74 234 90Z", SKIN)}</g></g>
  ${shape("M176 112C178 88 200 78 220 82C240 86 250 100 266 114C274 122 272 132 262 134C240 140 214 146 196 140C182 136 174 126 176 112Z", SKIN)}
  ${shape("M182 104C188 86 206 78 224 84C226 94 218 104 204 106C194 108 186 108 182 104Z", PLATE, 'class="fine"')}
  <g class="snout"><path d="M260 113C270 115 274 122 270 129C262 130 258 122 260 113Z" fill="${INK}"/>${line("M232 131Q244 134 254 128", INK, 3.2)}</g>
  ${face(`<g transform="translate(-1 0)">${eyes({ x: 224, y: 111 }, 11, 6)}</g>${cheeks(222, 126, 20)}`)}
  <g transform="translate(206 80) rotate(-12) scale(.86)">${hat}</g>`,
)}</g>`;
const plates = `${shape("M44 160C36 104 76 66 124 66S204 104 200 160C160 170 84 170 44 160Z", PLATE)}
  ${line("M92 74C80 98 76 132 80 164M118 68C108 96 106 134 108 166M144 70C140 98 138 134 138 166M168 80C168 104 168 136 168 164", DARK, 5)}
  ${line("M64 108C70 96 76 90 82 86", LIGHT, 5)}
  ${line("M56 132h.1M60 148h.1M184 118h.1M186 136h.1M184 152h.1", DARK, 6)}`;
const tail = rod("M48 158C30 156 18 164 10 176", DARK, 7);
const open = `<g class="unrolled">${tail}${foot(96, "#cfa48c")}${foot(176, "#cfa48c")}<g class="breath">${plates}</g>${foot(76)}${foot(156)}${head}</g>`;
/** Rolled up: its plates all round, and its hat on top whatever way it goes. */
const ball = `<g class="rolled"><g class="turning">
    <circle cx="150" cy="130" r="50" fill="${PLATE}" class="edge"/>
    ${line("M150 81C136 100 136 160 150 179M118 92C124 108 124 152 118 168M182 92C176 108 176 152 182 168", DARK, 5)}
    ${line("M108 118C110 108 114 102 118 98", LIGHT, 6)}
    ${shape("M192 104C204 116 204 144 192 156C186 146 186 114 192 104Z", SKIN, 'class="fine"')}
  </g><g transform="translate(150 80)">${hat}</g></g>`;

const drawing = `
  ${pose("sit", `${shadow(146, 86)}<g class="hop">${open}${ball}</g>${zzz(252, 56, "#c4b2e0")}`)}
  ${pose("walk", `${shadow(150, 48)}<g class="bob">${ball}</g>`)}`;

export default {
  id: "armadillo",
  name: { es: "Rodillo", en: "Rodillo" },
  draw: () => drawing,
  head: { x: 222, half: 50, eyes: 122 },
  paw: paw(SKIN),
  manner: manner({ speed: 1, acts: [hide, showOff, stroll] }),
} satisfies Rig;
