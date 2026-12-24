import type { PetItem } from "$lib/shop/items";

export default {
  id: "pet-home",
  kind: "pet",
  order: 0,
  name: { es: "Nocturna y Pochoclo", en: "Nocturna and Pochoclo" },
  price: 0,
  pet: null,
} satisfies PetItem;
