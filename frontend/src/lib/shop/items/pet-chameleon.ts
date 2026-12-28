import type { PetItem } from "$lib/shop/items";

export default {
  id: "pet-chameleon",
  kind: "pet",
  order: 29,
  name: { es: "Neón, el camaleón", en: "Neón the chameleon" },
  price: 1000,
  pet: "chameleon",
  by: "night",
} satisfies PetItem;
