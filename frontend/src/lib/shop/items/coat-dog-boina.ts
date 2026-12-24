import type { CoatItem } from "$lib/shop/items";

export default {
  id: "coat-dog-boina",
  kind: "coat",
  order: 50,
  name: { es: "Pochoclo de boina", en: "Pochoclo in a beret" },
  price: 400,
  of: "dog",
  coat: {
    hat: `<g transform="translate(4 -42) rotate(-8)"><path d="M-34 4C-46-8-26-25 2-25S46-12 34 3Q0-7-34 4Z" fill="#b3261e" stroke="#5e120e" stroke-width="2.6"/><path d="M-31 5Q0-8 32 4L31 10Q0-1-30 11Z" fill="#8c1f26" stroke="#5e120e" stroke-width="2.2"/><path d="M-22-9Q-10-19 6-19" stroke="#d9605a" stroke-width="3.500"/><path d="M2-25q-1-6 3-8" stroke="#5e120e" stroke-width="4"/></g>`,
  },
} satisfies CoatItem;
