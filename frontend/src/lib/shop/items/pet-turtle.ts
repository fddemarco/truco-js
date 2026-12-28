import type { PetItem } from "$lib/shop/items";

export default {
  id: "pet-turtle",
  kind: "pet",
  order: 21,
  name: { es: "Siglo, la tortuga", en: "Siglo the tortoise" },
  price: 1000,
  pet: "turtle",
  by: "day",
} satisfies PetItem;
