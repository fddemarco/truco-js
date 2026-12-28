/**
 * Tiburcio, the carpincho: a loaf with a square muzzle, whom nothing bothers. A tap puts another
 * orange on his head, until they all fall.
 */
import "./carpincho.css";
import { hide, manner, nap, stay, stroll } from "../acts";
import { INK, paw } from "../kit";
import type { Rig } from "../rigs";

const FUR = "#b97f49";
const LIGHT = "#d6a269";
const DARK = "#8f5d33";
const MUZZLE = "#7a4c2b";
const FOOT = "#5a3820";

const shadow = (cx: number, rx: number) =>
  `<ellipse cx="${cx}" cy="181" rx="${rx}" ry="7" fill="rgb(0 0 0/.35)"/>`;
/** Coarse hair: short strokes, all the same way. */
const hair = (list: [x: number, y: number][], colour = DARK) =>
  `<path d="${list.map(([x, y]) => `M${x} ${y}l-6 8`).join("")}" stroke="${colour}" stroke-width="4"/>`;

/** One with its leaf, whose bottom is on 0 0. */
const orange = `<circle cy="-15" r="15" fill="#f59322" class="edge"/><path d="M-9-19c2-5 6-8 10-8" stroke="#ffd08a" stroke-width="4"/><path d="M1-29c3-8 12-10 18-6-4 7-12 10-18 6z" fill="#4e9a3a" class="fine"/>`;
/** On his head: his own, and the two that a tap throws him. */
const oranges = `<g class="pile">${[
  [0, 0],
  [2, -28],
  [-1, -56],
]
  .map(
    ([x, y], i) => `<g transform="translate(${x} ${y})"><g class="orange o${i}">${orange}</g></g>`,
  )
  .join("")}</g>`;

const ear = (s: -1 | 1) =>
  `<g class="ear ${s < 0 ? "l" : "r"}" style="transform-origin:${s * 33}px -36px"><ellipse cx="${s * 33}" cy="-45" rx="8" ry="9" fill="${FUR}" class="edge"/><ellipse cx="${s * 33}" cy="-43" rx="3.500" ry="4.500" fill="${FOOT}"/></g>`;
const eye = (s: -1 | 1) =>
  `<g class="open"><g class="eye" style="transform-origin:${s * 28}px -13px"><g class="look"><ellipse cx="${s * 28}" cy="-12" rx="6.500" ry="7" fill="${INK}"/><circle cx="${s * 28 + 2.2}" cy="-13" r="2.200" fill="#fff"/></g></g><path d="M${s * 28 - 10}-14C${s * 28 - 8}-24 ${s * 28 + 8}-24 ${s * 28 + 10}-14Z" fill="${DARK}"/><path d="M${s * 28 - 10}-14H${s * 28 + 10}" stroke="${INK}" stroke-width="3.500"/></g>
  <path class="shut" d="M${s * 28 - 8}-12q8 7 16 0" stroke="${INK}" stroke-width="3.800"/>`;
/** From the front, centred on 0 0: he looks at you whichever way he goes. */
const head = `${ear(-1)}${ear(1)}
  <path d="M-38-30C-35-45-19-49 0-49S35-45 38-30C44-10 48 12 45 28C41 44 23 48 0 48S-41 44-45 28C-48 12-44-10-38-30Z" fill="${FUR}" class="edge"/>
  ${hair([
    [-8, -40],
    [6, -41],
    [19, -37],
    [-19, -34],
    [0, -30],
    [12, -27],
  ])}
  <path d="M-25-4C-20-12-10-13 0-13S20-12 25-4C35 12 37 30 30 40C21 46 10 47 0 47S-21 46-30 40C-37 30-35 12-25-4Z" fill="${MUZZLE}"/>
  ${eye(-1)}${eye(1)}
  <ellipse cx="-38" cy="8" rx="6" ry="4" fill="#e8896a" opacity=".7"/><ellipse cx="38" cy="8" rx="6" ry="4" fill="#e8896a" opacity=".7"/>
  <path d="M-7-1C-14-5-19 1-15 7M7-1C14-5 19 1 15 7" stroke="${INK}" stroke-width="5"/>
  <path d="M0 17V29M-17 30Q-8 35 0 29Q8 35 17 30" stroke="${INK}" stroke-width="3.500"/>
  <path d="M-25 19h.1M-20 24h.1M25 19h.1M20 24h.1" stroke="${INK}" stroke-width="3.200"/>
  <g transform="translate(0 -46)">${oranges}</g>`;

const foot = (x: number, w = 15) =>
  `<path d="M${x - w} 180c-3-11 4-16 ${w}-16s${w + 3} 5 ${w} 16z" fill="${FOOT}" class="edge"/><path d="M${x - 5} 179v-5M${x + 5} 179v-5" stroke="${INK}" stroke-width="2.500"/>`;
const leg = (x: number, beat: 0 | 1, far = false) =>
  `<g class="leg beat-${beat}" style="transform-origin:${x}px 142px"><path d="M${x} 138V172h5" stroke="${INK}" stroke-width="27"/><path d="M${x} 138V168" stroke="${far ? DARK : FUR}" stroke-width="20"/><path d="M${x} 171h5" stroke="${FOOT}" stroke-width="20"/></g>`;
const coat = (at: string) =>
  `<g transform="${at}">${hair([
    [70, 122],
    [90, 116],
    [108, 126],
    [84, 138],
    [122, 114],
    [64, 142],
    [100, 144],
  ])}</g>`;

const drawing = `
  <g class="pose sit">
    ${shadow(136, 88)}
    <g class="breath">
      <path d="M58 178C40 158 44 112 82 100C112 90 164 92 186 112C206 130 208 160 202 178Z" fill="${FUR}" class="edge"/>
      <path d="M150 178C146 158 154 142 176 142S206 158 203 178Z" fill="${LIGHT}"/>
      <path d="M72 178C62 156 78 140 98 144C118 148 124 166 118 178" fill="${FUR}" stroke="${INK}" stroke-width="4"/>
      ${coat("translate(4 -4)")}
    </g>
    ${foot(98, 20)}${foot(164)}${foot(194)}
    <g transform="translate(178 92)"><g class="nod">${head}</g></g>
  </g>
  <g class="pose walk">
    ${shadow(140, 92)}
    <g class="bob">
      ${leg(104, 1, true)}${leg(186, 0, true)}
      <path d="M52 128C48 98 78 84 124 84S202 92 208 122C210 148 180 158 130 158S56 154 52 128Z" fill="${FUR}" class="edge"/>
      <path d="M72 147C96 157 168 157 192 145C180 154 158 156 130 156S84 155 72 147Z" fill="${LIGHT}"/>
      ${coat("translate(0 -14)")}
      ${leg(82, 0)}${leg(170, 1)}
      <g transform="translate(212 92)"><g class="nod">${head}</g></g>
    </g>
  </g>
  <g class="pose lie">
    ${shadow(142, 104)}
    <g class="breath">
      <path d="M40 178C28 152 48 128 96 124C144 120 190 132 200 178Z" fill="${FUR}" class="edge"/>
      ${coat("translate(10 18)")}
    </g>
    <path d="M52 173H78M226 174H250" stroke="${INK}" stroke-width="18"/><path d="M52 173H78M226 174H250" stroke="${FOOT}" stroke-width="11"/>
    <g transform="translate(196 134)"><g class="nod">${head}</g></g>
    <g class="zzz">${[0, 1, 2].map((i) => `<path style="--i:${i}" d="M0 0h11l-11 13h11" stroke="${INK}" stroke-width="2.800"/>`).join("")}</g>
  </g>`;

export default {
  id: "carpincho",
  name: "Tiburcio",
  draw: () => drawing,
  head: { x: 178, half: 50, eyes: 104 },
  paw: paw(FOOT),
  manner: manner({
    speed: 0.5,
    asleep: "lie",
    beaten: ["sit", "pile"],
    called: stay("sit", "gaze", 6000),
    // An orange more each time, and then all down.
    tapped: ({ mood }) => {
      if (mood === "tumble") return null;
      if (mood === "happy") return [stay("sit", "pile", 4000)];
      if (mood === "pile") return [stay("sit", "tumble", 1100)];
      return [stay("sit", "happy", 4000)];
    },
    acts: [hide, nap, stroll],
  }),
} satisfies Rig;
