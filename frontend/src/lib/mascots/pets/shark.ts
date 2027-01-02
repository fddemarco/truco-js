import "./shark.css";
import { hide, manner, showOff, stroll } from "../acts";
import type { Rig } from "../rigs";
import { cheeks, eyes, face, INK, line, paw, pose, shape, snout, tilts, zzz } from "../kit";

const BACK = "#4d7f8c";
const DARK = "#386472";
const LIGHT = "#7fb0ba";
const BELLY = "#f3f6f2";

/** The table opens round it like water, and closes behind. */
const pool = (rx: number) =>
  `<g class="ripples"><ellipse cx="150" cy="178" rx="${rx + 26}" ry="12" stroke="#7a4a20" stroke-opacity=".4" stroke-width="3"/></g><ellipse cx="150" cy="178" rx="${rx + 8}" ry="8" fill="#5a3214" fill-opacity=".62" stroke="#4a2810" stroke-width="3"/>`;
const cap = `<g transform="translate(152 24) rotate(7)">${shape("M-34-2C-44-20-22-32 0-32S44-20 34-2Z", "#fff")}${line("M-18-24C-22-16-22-10-20-4M18-24C22-16 22-10 20-4", "#cdd8dc", 3.4)}${shape("M-36-4C-36-10-30-10-26-9Q0-4 26-9C30-10 36-10 36-4L34 8Q0 16-34 8Z", "#fff")}${line("M-33 3Q0 10 33 3", "#2f62b0", 4.6)}</g>`;
const front = `
  <g class="fin l">${shape("M104 122C82 122 64 136 58 158C78 160 96 156 110 146Z", DARK)}</g>
  <g class="fin r">${shape("M196 122C218 122 236 136 242 158C222 160 204 156 190 146Z", DARK)}</g>
  ${shape("M150 16C188 24 208 70 207 116C206 146 204 166 200 179C176 186 124 186 100 179C96 166 94 146 93 116C92 70 112 24 150 16Z", BACK)}
  ${line("M130 38C118 50 110 64 107 80", LIGHT, 6)}
  <path d="M150 96C184 96 199 108 198 128C197 150 195 166 192 178C172 183 128 183 108 178C105 166 103 150 102 128C101 108 116 96 150 96Z" fill="${BELLY}"/>
  ${line("M99 136q7 4 6 12M101 151q6 4 5 11M201 136q-7 4-6 12M199 151q-6 4-5 11", INK, 3)}
  ${face(eyes({ x: 150, y: 78 }, 33, 8.5) + cheeks(150, 96, 45))}
  <g class="snout">${line("M143 66h.1M157 66h.1", INK, 4)}<g class="jaw">${shape("M112 102C130 113 170 113 188 102C188 130 172 146 150 146S112 130 112 102Z", "#8a2a38")}<path d="M136 138C140 130 160 130 164 138C160 143 156 145 150 145S140 143 136 138Z" fill="#e8717f"/>
    <path d="M114 104l7 12 8-8 8 11 7-9 6 10 6-10 7 9 8-11 8 8 7-12C168 113 132 113 114 104Z" fill="#fff" class="fine"/></g></g>${cap}`;
/** The edge of the table in front of it. */
const rim = line("M96 180C120 190 180 190 204 180", "#4a2810", 4.5);

const drawing = `
  ${pose("sit", `${pool(56)}<g class="dive"><g class="hop"><g class="breath">${tilts(150, 180, front)}</g></g></g>${rim}${zzz(214, 44, "#c4b2e0")}`)}
  ${pose(
    "walk",
    `<g class="ripples"><ellipse cx="150" cy="178" rx="98" ry="13" stroke="#7a4a20" stroke-opacity=".4" stroke-width="3"/></g>
    <path d="M70 178C96 169 206 168 236 178C206 188 96 188 70 178Z" fill="#5a3214" fill-opacity=".62" stroke="#4a2810" stroke-width="3"/>
    ${line("M56 171L26 166M54 184L18 188", "#7a4a20", 3.4)}
    <g class="bob">${shape("M108 178C114 138 138 104 186 94C178 122 184 154 198 178Z", BACK)}${line("M128 150C136 130 148 118 164 111", LIGHT, 5.5)}</g>`,
  )}`;

export default {
  id: "shark",
  name: { es: "Sharky", en: "Sharky" },
  draw: () => drawing,
  head: { x: 150, half: 62, eyes: 92 },
  paw: paw(DARK),
  manner: manner({ speed: 0.95, acts: [hide, showOff, stroll] }),
} satisfies Rig;
