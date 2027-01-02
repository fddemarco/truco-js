import type { CoatItem } from "$lib/shop/items";

export default {
  id: "coat-cat-top-hat",
  kind: "coat",
  order: 20,
  name: { es: "Nocturna de galera", en: "Nocturna in a top hat" },
  price: 500,
  of: "cat",
  coat: {
    hat: `<g transform="translate(2 -24) rotate(7)"><path d="M-16-3L-18-38Q0-45 18-38L16-3Z" fill="#2c2740" stroke="#06050a" stroke-width="2.6"/><path d="M-16.500-4L-17.300-15Q0-9 17.300-15L16.500-4Z" fill="#b3261e"/><path d="M-11-34L-10-17" stroke="#5a5478" stroke-width="3"/><path d="M-29-3Q0 9 29-3Q26 7 0 8T-29-3Z" fill="#2c2740" stroke="#06050a" stroke-width="2.6"/></g>`,
  },
} satisfies CoatItem;
