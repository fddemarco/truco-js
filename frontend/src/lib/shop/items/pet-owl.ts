import type { PetItem } from "$lib/shop/items";

export default {
  id: "pet-owl",
  kind: "pet",
  order: 25,
  name: { es: "Desvelo", en: "Desvelo" },
  price: 1000,
  pet: "owl",
  by: "night",
} satisfies PetItem;
