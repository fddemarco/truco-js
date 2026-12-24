import type { CoatItem } from "$lib/shop/items";

export default {
  id: "coat-dog-own",
  kind: "coat",
  order: 30,
  name: { es: "Pochoclo", en: "Pochoclo" },
  price: 0,
  of: "dog",
  coat: null,
} satisfies CoatItem;
