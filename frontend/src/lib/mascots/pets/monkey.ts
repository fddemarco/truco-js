import "./monkey.css";
import { hide, manner, showOff, stroll } from "../acts";
import type { Rig } from "../rigs";
import {
  cheeks,
  ears,
  eyes,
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

const FUR = "#8d6a4f";
const FACE = "#f0cfa6";
const TUFT = "#fff8ea";

/** The white tufts of a tití's ears. */
const tuft = (s: -1 | 1) =>
  `<g transform="translate(150 76) scale(${s} 1)">${shape("M36-14C48-34 66-36 72-26C82-22 82-10 76-4C82 6 74 16 64 14C54 20 42 14 38 6Z", TUFT)}${line("M50-14L62-18M52-3L66-3M50 6L60 8", "#d9c7a6", 3)}</g>`;
const tail = `<g class="tail">${rod("M176 160C222 170 246 146 238 116C232 94 206 98 208 116", FUR, 9)}${line("M200 165l3-10M222 158l-7-8M236 140l-10-3M238 120l-10 1", "#5f4531", 4)}</g>`;
const arm = (s: -1 | 1) =>
  `<g class="arm ${s < 0 ? "l" : "r"}">${rod(`M${150 + s * 26} 126C${150 + s * 42} 134 ${150 + s * 40} 150 ${150 + s * 26} 156`, FUR, 10)}<circle cx="${150 + s * 24}" cy="157" r="7" fill="${FACE}" class="fine"/></g>`;
const foot = (x: number) =>
  shape(`M${x - 15} 180c-2-10 6-15 15-15s17 5 15 15z`, FACE, 'class="fine"');
const head = `<g class="nod">${ears(tuft(-1) + tuft(1))}
  ${shape("M150 32C178 32 194 50 194 76S176 118 150 118S106 102 106 76S122 32 150 32Z", FUR)}
  <g class="face"><path d="M150 62C160 48 184 54 184 76C184 98 168 111 150 111S116 98 116 76C116 54 140 48 150 62Z" fill="${FACE}"/>
  ${eyes({ x: 150, y: 76 }, 17, 8.5)}${cheeks(150, 90, 25)}</g>
  ${snout(line("M146 86h.1M154 86h.1", INK, 3.2) + line("M140 95Q150 103 160 95", INK, 3.4))}
  <g class="peel" transform="translate(150 36)">${fine("M-8-2C-30-6-40 6-44 20C-30 20-18 14-10 6Z", "#ffd23f")}${fine("M8-2C30-6 40 6 44 20C30 20 18 14 10 6Z", "#ffd23f")}${fine("M-11 4C-13-10-8-20-3-30L4-30C9-20 13-10 11 4C6 12-6 12-11 4Z", "#ffdf6b")}${line("M-1-31v-4", "#6b4a1a", 6)}</g></g>`;
const body = `${shape("M150 104C176 104 188 126 186 148C184 168 170 174 150 174S116 168 114 148C112 126 124 104 150 104Z", FUR)}<ellipse cx="150" cy="146" rx="21" ry="22" fill="${FACE}"/>`;

const drawing = `
  ${pose("sit", `${shadow(150, 60)}<g class="hop"><g class="breath">${tail}${body}${foot(128)}${foot(172)}${tilts(150, 116, head)}${arm(-1)}${arm(1)}</g></g>${zzz(238, 40)}`)}
  ${pose("walk", `${shadow(150, 56)}${leg(130, 160, 0, foot(130))}${leg(170, 160, 1, foot(170))}<g class="waddle"><g class="bob">${tail}${body}${head}${arm(-1)}${arm(1)}</g></g>`)}`;

export default {
  id: "monkey",
  name: { es: "Batuque", en: "Batuque" },
  draw: () => drawing,
  head: { x: 150, half: 82, eyes: 88 },
  paw: paw(FUR),
  manner: manner({ speed: 0.9, acts: [hide, showOff, stroll] }),
} satisfies Rig;
