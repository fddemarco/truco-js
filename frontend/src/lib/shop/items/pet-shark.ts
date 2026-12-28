import type { PetItem } from "$lib/shop/items";

export default {
  id: "pet-shark",
  kind: "pet",
  order: 28,
  name: { es: "Sharky", en: "Sharky" },
  price: 1000,
  pet: "shark",
  by: "night",
} satisfies PetItem;
