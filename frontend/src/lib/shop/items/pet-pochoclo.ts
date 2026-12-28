import type { PetItem } from "$lib/shop/items";

export default {
  id: "pet-pochoclo",
  kind: "pet",
  order: 5,
  name: { es: "Pochoclo", en: "Pochoclo" },
  price: 1000,
  pet: "dog",
  by: "day",
} satisfies PetItem;
