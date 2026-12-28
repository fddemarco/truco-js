import type { PetItem } from "$lib/shop/items";

export default {
  id: "pet-crow",
  kind: "pet",
  order: 26,
  name: { es: "Tizne, el cuervo", en: "Tizne the crow" },
  price: 1000,
  pet: "crow",
  by: "night",
} satisfies PetItem;
