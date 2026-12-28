import type { PetItem } from "$lib/shop/items";

export default {
  id: "pet-owl",
  kind: "pet",
  order: 25,
  name: { es: "Desvelo, el búho", en: "Desvelo the owl" },
  price: 1000,
  pet: "owl",
  by: "night",
} satisfies PetItem;
