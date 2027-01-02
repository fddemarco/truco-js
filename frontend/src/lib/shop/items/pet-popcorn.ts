import type { PetItem } from "$lib/shop/items";

export default {
  id: "pet-popcorn",
  kind: "pet",
  order: 5,
  name: { es: "Pochoclo", en: "Popcorn" },
  price: 1000,
  pet: "dog",
  by: "day",
} satisfies PetItem;
