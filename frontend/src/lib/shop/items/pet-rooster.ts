import type { PetItem } from "$lib/shop/items";

export default {
  id: "pet-rooster",
  kind: "pet",
  order: 22,
  name: { es: "Compadre", en: "Compadre" },
  price: 1000,
  pet: "rooster",
  by: "day",
} satisfies PetItem;
