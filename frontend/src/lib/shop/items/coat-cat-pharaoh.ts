import type { CoatItem } from "$lib/shop/items";

const GOLD = "#f2b632";
const BLUE = "#1f4fa3";
const LINE = `stroke="#06050a" stroke-width="2.6"`;

/** The nemes: a headcloth in gold and lapis, with a lappet at each side of her face. */
const LAPPET = "M29-8C35 2 36 12 34 20C33 28 34 34 36 41H53C54 28 53 6 45-14Z";
const CROWN =
  "M-46-13C-45-36-24-47 0-47S45-36 46-13C40-9 34-6 30-5C26-17 14-21.500 0-21.500S-26-17-30-5C-34-6-40-9-46-13Z";
const side = (s: -1 | 1) => `<g transform="scale(${s} 1)">
  <path d="${LAPPET}" fill="${GOLD}" ${LINE}/>
  <path d="M34.500 6Q44 9 52 4M34.500 15Q44 18 53.500 13M34 24Q44 27 53.500 22M34.500 33Q44 36 53.500 31" stroke="${BLUE}" stroke-width="4.200" stroke-linecap="butt"/>
  <path d="M36 38.200H53" stroke="#fff0b0" stroke-width="3" stroke-linecap="butt"/>
  <path d="${LAPPET}" ${LINE}/></g>`;
/** The cobra on the band. */
const COBRA = `<path d="M0-24C-9-29-10-39-4-44C-3-51 3-51 4-44C10-39 9-29 0-24Z" fill="${GOLD}" ${LINE}/><path d="M0-28C-4-32-4-37 0-41C4-37 4-32 0-28Z" fill="#d8392b"/><path d="M-2.200-44.500h.1M2.200-44.500h.1" stroke="#06050a" stroke-width="2.600"/>`;

export default {
  id: "coat-cat-pharaoh",
  kind: "coat",
  order: 10,
  name: { es: "Nocturna faraona", en: "Pharaoh Nocturna" },
  price: 500,
  of: "cat",
  coat: {
    hat: `${side(-1)}${side(1)}
  <path d="${CROWN}" fill="${GOLD}" ${LINE}/>
  <path d="M-15-43.500C-22-37-25-28-25.500-17M15-43.500C22-37 25-28 25.500-17M-27-38C-34-30-37-20-37-10M27-38C34-30 37-20 37-10" stroke="${BLUE}" stroke-width="4.200" stroke-linecap="butt"/>
  <path d="M-30-5C-26-17-14-21.500 0-21.500S26-17 30-5" stroke="#06050a" stroke-width="8.500" stroke-linecap="butt"/><path d="M-30-5C-26-17-14-21.500 0-21.500S26-17 30-5" stroke="#ffd75e" stroke-width="4.600" stroke-linecap="butt"/>${COBRA}`,
  },
} satisfies CoatItem;
