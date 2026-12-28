import type { CoatItem } from "$lib/shop/items";

export default {
  id: "coat-cat-own",
  kind: "coat",
  order: 0,
  name: { es: "Al natural", en: "No outfit" },
  price: 0,
  of: "cat",
  coat: null,
} satisfies CoatItem;
