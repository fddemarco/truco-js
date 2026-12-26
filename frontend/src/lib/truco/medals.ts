/** What is drawn on each of truco's medals ($lib/achievements/medal), 64 × 64 inside a disc of
 * radius 25 in the middle. */
import { INK } from "../achievements/medal.ts";

const fill = (body: string) => `<g fill="${INK}">${body}</g>`;
const line = (body: string, width = 3) =>
  `<g fill="none" stroke="${INK}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
const HOLE = "#00000088";
const RED = "#f0563e";

const person = (x: number, y: number, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="-7" r="6"/><path d="M-11 12 a11 11 0 0 1 22 0 z"/></g>`;
const flame = (x: number, y: number, s: number, colour: string) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -14 c2 7 10 10 10 19 a10 10 0 0 1 -20 0 c0 -5 3 -7 5 -10 c0 4 1 6 4 7 c-2 -6 -1 -11 1 -16 z" fill="${colour}"/>`;
const sword = (angle: number) =>
  `<g transform="rotate(${angle} 32 32)"><path d="M32 13 l3 5 v21 h-6 v-21 z"/><rect x="25" y="40" width="14" height="3.5" rx="1.5"/><rect x="30.2" y="43" width="3.6" height="8" rx="1.5"/></g>`;
const card = (x: number, y: number, angle: number, inner = "") =>
  `<g transform="rotate(${angle} ${x} ${y + 12})"><rect x="${x - 8}" y="${y - 12}" width="16" height="24" rx="2.5" fill="${INK}" stroke="#2b1507" stroke-width="1.2"/>${inner}</g>`;
const face = (eyes: string, mouth: string) =>
  fill(`<circle cx="32" cy="32" r="17"/>`) +
  `<g fill="none" stroke="#2b1507" stroke-width="3" stroke-linecap="round">${eyes}${mouth}</g>`;
const digits = (text: string, x: number, y: number, size: number, colour: string) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="bold" font-size="${size}" fill="${colour}">${text}</text>`;

export const GLYPHS = {
  // a cup
  ganador:
    fill(
      `<path d="M22 17 h20 v9 a10 10 0 0 1 -20 0 z"/><rect x="30" y="35" width="4" height="7"/><rect x="24" y="42" width="16" height="4.5" rx="1.5"/>`,
    ) + line(`<path d="M22 20 h-5 a7 7 0 0 0 7 9"/><path d="M42 20 h5 a7 7 0 0 1 -7 9"/>`, 2.5),
  solista: fill(person(32, 34, 1.25)),
  dupla: fill(person(23.5, 34) + person(41, 34)),
  dupla_picante: fill(person(22, 36, 0.9) + person(42, 36, 0.9)) + flame(32, 21, 0.62, RED),
  // a round table and its six
  mesa_redonda: fill(
    `<circle cx="32" cy="32" r="9"/>` +
      [0, 60, 120, 180, 240, 300]
        .map((a) => `<circle cx="32" cy="16" r="4" transform="rotate(${a} 32 32)"/>`)
        .join(""),
  ),
  // the book of rules
  de_reglamento:
    fill(
      `<path d="M32 21 c-5 -4 -11 -4 -16 -3 v24 c5 -1 11 -1 16 3 c5 -4 11 -4 16 -3 v-24 c-5 -1 -11 -1 -16 3 z"/>`,
    ) +
    `<path d="M32 21 v24 M20 25 h7 M20 31 h7 M37 25 h7 M37 31 h7" stroke="${HOLE}" stroke-width="2"/>`,
  // hills under the sun
  todo_terreno: fill(`<circle cx="42" cy="21" r="5"/><path d="M11 43 l14 -22 8 12 4 -6 14 16 z"/>`),
  // a party hat
  fiestero:
    fill(`<path d="M32 17 l12 28 h-24 z"/><circle cx="32" cy="15" r="4"/>`) +
    `<g fill="${RED}"><circle cx="31" cy="29" r="2.2"/><circle cx="36" cy="38" r="2.2"/><circle cx="27" cy="39" r="2.2"/></g>`,
  agresivo: flame(32, 32, 1.35, INK) + flame(32, 38, 0.6, RED),
  // a shield
  prudente:
    fill(`<path d="M32 14 l15 5 v11 c0 10 -7 16 -15 20 c-8 -4 -15 -10 -15 -20 v-11 z"/>`) +
    `<path d="M25 32 l5 5 9 -10" fill="none" stroke="${HOLE}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  // a megaphone
  ruidoso:
    fill(`<path d="M15 28 h8 l15 -9 v26 l-15 -9 h-8 z"/><path d="M20 38 h6 l2 9 h-6 z"/>`) +
    line(`<path d="M43 26 a8 8 0 0 1 0 12"/><path d="M47 21 a15 15 0 0 1 0 22"/>`, 2.6),
  // a mask
  mentiroso:
    fill(`<path d="M13 25 q19 -8 38 0 q1 14 -10 15 q-6 0 -9 -6 q-3 6 -9 6 q-11 -1 -10 -15 z"/>`) +
    `<g fill="${HOLE}"><ellipse cx="23.5" cy="31" rx="4.5" ry="3"/><ellipse cx="40.5" cy="31" rx="4.5" ry="3"/></g>`,
  // a wink, and a face that says nothing
  cara_de_truco: face(
    `<path d="M22 28 h7"/><path d="M39 27 v2"/>`,
    `<path d="M25 38 q8 6 14 -2"/>`,
  ),
  cara_de_poker: face(`<path d="M25 27 v2"/><path d="M39 27 v2"/>`, `<path d="M25 39 h14"/>`),
  mano_a_mano: fill(sword(40) + sword(-40)),
  // the swords and the two teams
  duelo_de_equipos: fill(
    sword(40) +
      sword(-40) +
      `<circle cx="14.5" cy="29" r="3"/><circle cx="14.5" cy="37" r="3"/><circle cx="49.5" cy="29" r="3"/><circle cx="49.5" cy="37" r="3"/>`,
  ),
  // a bot
  los_conozco_a_todos:
    fill(
      `<rect x="17" y="24" width="30" height="21" rx="5"/><rect x="30.5" y="16" width="3" height="8"/><circle cx="32" cy="15" r="3"/>`,
    ) +
    `<g fill="${HOLE}"><circle cx="26" cy="33" r="3"/><circle cx="38" cy="33" r="3"/><rect x="26" y="39" width="12" height="2.4" rx="1"/></g>`,
  // straight on
  sin_achicarse: fill(`<path d="M32 13 l14 16 h-8 v19 h-12 v-19 h-8 z"/>`),
  // a word nobody said
  mudo:
    fill(
      `<path d="M18 19 h28 a4 4 0 0 1 4 4 v14 a4 4 0 0 1 -4 4 h-15 l-9 8 v-8 h-4 a4 4 0 0 1 -4 -4 v-14 a4 4 0 0 1 4 -4 z"/>`,
    ) +
    `<path d="M26 24 l12 12 M38 24 l-12 12" stroke="${RED}" stroke-width="4" stroke-linecap="round"/>`,
  // the worst card of the deck
  maestro_del_engano: `<g transform="translate(32 32) scale(1.4) translate(-32 -32)">${card(32, 32, -8, digits("4", 32, 37.5, 16, "#a32430"))}</g>`,
  envido_perfecto: digits("33", 32, 42, 29, INK),
  // the box of matches they didn't get out of
  ni_a_las_buenas: line(
    `<path d="M20 20 v24 M20 20 h24 M44 20 v24 M20 44 h24 M22 42 l20 -20"/>`,
    3.6,
  ),
  paliza: digits("0", 32, 44, 35, INK),
  // one hair
  por_un_pelo: line(`<path d="M22 47 c18 -4 -4 -14 10 -18 c9 -3 4 -10 10 -14"/>`, 2.6),
  de_entre_los_muertos:
    fill(`<path d="M32 14 a16 15 0 0 0 -10 27 v6 h20 v-6 a16 15 0 0 0 -10 -27 z"/>`) +
    `<g fill="${HOLE}"><circle cx="25.5" cy="30" r="4.2"/><circle cx="38.5" cy="30" r="4.2"/><path d="M32 34 l2.5 4.5 h-5 z"/><path d="M28 43 h1.6 v4 h-1.6 z M34.4 43 h1.6 v4 h-1.6 z"/></g>`,
  // the sword over the club
  duelo_de_anchos:
    `<g transform="rotate(-42 32 32)" fill="#7fae55"><path d="M29 49 l-3 -27 a6 7 0 0 1 12 0 l-3 27 z"/></g>` +
    fill(sword(40)),
  mano_sonada: card(23, 31, -18) + card(32, 29, 0) + card(41, 31, 18) + star(32, 29),
};

function star(x: number, y: number): string {
  return `<path transform="translate(${x} ${y})" d="M0 -8 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2 z" fill="${RED}"/>`;
}
