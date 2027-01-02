import "./owl.css";
import { hide, manner, showOff, stroll } from "../acts";
import type { Rig } from "../rigs";
import {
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

const PLUME = "#7d6190";
const DARK = "#5b4470";
const PALE = "#e9d9c4";

const foot = (x: number) => rod(`M${x} 168V176M${x} 177l-9 2M${x} 177l9 2`, "#f0a52a", 4);
const wing = (s: -1 | 1) =>
  `<g class="wing ${s < 0 ? "l" : "r"}">${shape(`M${150 + s * 46} 102C${150 + s * 72} 116 ${150 + s * 72} 146 ${150 + s * 52} 164C${150 + s * 38} 150 ${150 + s * 36} 122 ${150 + s * 46} 102Z`, DARK)}</g>`;
const side = (s: -1 | 1) => {
  const x = 150 + s * 25;
  return `<circle cx="${x}" cy="78" r="26" fill="${PALE}" class="fine"/>
    <g class="open"><g class="eye" style="transform-origin:0 78px"><circle cx="${x}" cy="78" r="17" fill="#ffc62e" class="fine"/><g class="look"><circle cx="${x}" cy="78" r="9.500" fill="${INK}"/><circle cx="${x + 4}" cy="74" r="3.400" fill="#fff"/></g></g></g>
    <g class="shut">${line(`M${x - 13} 78q13 11 26 0`, INK, 4)}</g><g class="joy">${line(`M${x - 13} 83q13-15 26 0`, INK, 4.4)}</g>`;
};
const head = `<g class="head">
  ${shape("M92 82C90 60 92 46 88 30C104 32 114 38 122 44C140 38 160 38 178 44C186 38 196 32 212 30C208 46 210 60 208 82C208 108 184 122 150 122S92 108 92 82Z", PLUME)}
  ${face(side(-1) + side(1))}
  ${snout(fine("M150 82C158 84 160 92 150 106C140 92 142 84 150 82Z", "#f0a52a"))}
  <g class="nightcap">${shape("M112 46C116 20 140 8 164 8C190 10 212 26 226 50C212 44 200 36 188 46Z", "#4f86c6")}${line("M134 24l10 18M160 14l8 26M188 20l-2 20", "#8fc0ee", 5)}${shape("M106 50C106 42 112 40 118 40H184C190 40 194 44 194 50S190 58 184 58H118C112 58 106 56 106 50Z", "#fff6e4")}<circle cx="227" cy="56" r="10" fill="#fff6e4" class="edge"/></g></g>`;
const chest = [
  [136, 134],
  [150, 134],
  [164, 134],
  [129, 146],
  [143, 146],
  [157, 146],
  [171, 146],
  [136, 158],
  [150, 158],
  [164, 158],
];
const body = `${shape("M150 74C190 74 204 106 204 134C204 160 182 172 150 172S96 160 96 134C96 106 110 74 150 74Z", PLUME)}
  <path d="M150 104C176 104 186 120 186 138C186 156 172 166 150 166S114 156 114 138C114 120 124 104 150 104Z" fill="${PALE}"/>
  ${line(chest.map(([x, y]) => `M${x - 5} ${y}q5 6 10 0`).join(""), "#b89a7c", 3)}`;

const drawing = `
  ${pose("sit", `${shadow(150, 54)}${foot(132)}${foot(168)}<g class="hop"><g class="breath">${body}${wing(-1)}${wing(1)}${tilts(150, 92, head)}</g></g>${zzz(232, 36, "#c4b2e0")}`)}
  ${pose("walk", `${shadow(150, 54)}${leg(132, 160, 0, foot(132))}${leg(168, 160, 1, foot(168))}<g class="waddle"><g class="bob">${body}${wing(-1)}${wing(1)}${head}</g></g>`)}`;

export default {
  id: "owl",
  name: { es: "Desvelo", en: "Desvelo" },
  draw: () => drawing,
  head: { x: 150, half: 82, eyes: 94 },
  paw: paw("#f0a52a"),
  manner: manner({ speed: 0.4, acts: [hide, showOff, stroll] }),
} satisfies Rig;
