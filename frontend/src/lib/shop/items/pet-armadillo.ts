import type { PetItem } from "$lib/shop/items";

export default {
  id: "pet-armadillo",
  kind: "pet",
  order: 27,
  name: { es: "Rodillo, la mulita", en: "Rodillo the armadillo" },
  price: 1000,
  pet: "armadillo",
  by: "night",
} satisfies PetItem;
