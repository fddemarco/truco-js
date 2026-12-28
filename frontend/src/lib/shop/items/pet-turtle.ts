import type { PetItem } from "$lib/shop/items";

export default {
  id: "pet-turtle",
  kind: "pet",
  order: 21,
  name: { es: "Siglo", en: "Siglo" },
  price: 1000,
  pet: "turtle",
  by: "day",
} satisfies PetItem;
