import type { PetItem } from "$lib/shop/items";

export default {
  id: "pet-ladybug",
  kind: "pet",
  order: 23,
  name: { es: "Suerte", en: "Suerte" },
  price: 1000,
  pet: "ladybug",
  by: "day",
} satisfies PetItem;
