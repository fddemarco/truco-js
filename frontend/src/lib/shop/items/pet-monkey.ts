import type { PetItem } from "$lib/shop/items";

export default {
  id: "pet-monkey",
  kind: "pet",
  order: 24,
  name: { es: "Batuque, el tití", en: "Batuque the marmoset" },
  price: 1000,
  pet: "monkey",
  by: "day",
} satisfies PetItem;
