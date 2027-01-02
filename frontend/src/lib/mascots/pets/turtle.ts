import "./turtle.css";
import { hide, manner, nap, stroll } from "../acts";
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
  shadow,
  shape,
  snout,
  tilts,
  zzz,
} from "../kit";

const SKIN = "#9cc063";
const DARK = "#7c9c48";

/** Off its shell, it goes in when it is startled. */
const head = `<g class="neck">
  ${shape("M176 152C204 158 214 140 214 118L250 116C254 154 232 180 190 172Z", SKIN)}
  <g class="nod">${tilts(
    236,
    128,
    `
    ${shape("M200 92C200 68 216 56 236 56S274 68 274 94C274 116 258 128 238 128S200 116 200 92Z", SKIN)}
    ${line("M214 76C218 69 224 65 232 64", "#c4dd94", 5)}
    ${face(eyes({ x: 238, y: 90 }, 20, 8) + cheeks(238, 105, 27, "#e8896a"))}
    ${snout(line("M224 106Q238 117 252 106", "#1d120b", 3.6) + line("M235 99h.1M241 99h.1", "#1d120b", 3))}
    <g class="daisy" transform="translate(224 54) rotate(-14)">${line("M0 6V-4", "#4e8a3a", 4)}${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="0" cy="-22" rx="6" ry="9" fill="#fff" class="fine" transform="rotate(${a} 0 -13)"/>`).join("")}<circle cx="0" cy="-13" r="6" fill="#ffc933" class="fine"/></g>`,
  )}
  </g></g>`;
const shell = `
  ${shape("M36 156C30 94 70 54 122 54S214 94 208 156C170 168 76 168 36 156Z", "#8a5a34")}
  <path d="M94 68H150L168 102L142 130H104L78 102Z" fill="#a87443" stroke="#5c391d" stroke-width="4"/>
  ${line("M78 102L44 112M168 102L202 112M104 130L92 160M142 130L154 160M94 68L86 60M150 68L160 60", "#5c391d", 4)}
  ${line("M102 79H142", "#d09a62", 5)}
  ${shape("M34 154C70 168 176 168 210 154C216 162 210 168 202 170C164 178 82 178 42 170C34 168 28 162 34 154Z", "#dcb272")}`;
const foot = (x: number, colour: string) =>
  shape(`M${x - 17} 180c-6-16 2-26 17-26s23 10 17 26z`, colour) +
  line(`M${x - 6} 179v-4M${x + 4} 179v-4`, "#1d120b", 2.4);
const tail = shape("M42 160C30 160 20 166 14 176C28 178 42 174 50 168Z", DARK);

const drawing = `
  ${pose("sit", `${shadow(140, 100)}${tail}${foot(98, DARK)}${foot(186, DARK)}${head}<g class="breath">${shell}</g>${foot(74, SKIN)}${foot(166, SKIN)}${zzz(262, 60)}`)}
  ${pose("walk", `${shadow(140, 100)}${leg(98, 150, 1, foot(98, DARK))}${leg(188, 150, 0, foot(188, DARK))}<g class="bob">${tail}${head}${shell}</g>${leg(72, 150, 0, foot(72, SKIN))}${leg(164, 150, 1, foot(164, SKIN))}`)}`;

export default {
  id: "turtle",
  name: { es: "Siglo", en: "Siglo" },
  draw: () => drawing,
  head: { x: 238, half: 44, eyes: 102 },
  paw: paw(SKIN),
  manner: manner({ speed: 0.17, acts: [hide, nap, stroll] }),
} satisfies Rig;
