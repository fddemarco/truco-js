import type { PetItem } from "$lib/shop/items";

export default {
  id: "pet-rooster",
  kind: "pet",
  order: 22,
  name: { es: "Compadre, el gallo", en: "Compadre the rooster" },
  price: 1000,
  pet: "rooster",
  by: "day",
} satisfies PetItem;
