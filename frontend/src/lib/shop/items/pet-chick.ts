import type { PetItem } from "$lib/shop/items";

export default {
  id: "pet-chick",
  kind: "pet",
  order: 20,
  name: { es: "Pío", en: "Pío" },
  price: 1000,
  pet: "chick",
  by: "day",
} satisfies PetItem;
