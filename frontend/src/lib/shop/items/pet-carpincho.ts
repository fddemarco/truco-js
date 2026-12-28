import type { PetItem } from "$lib/shop/items";

export default {
  id: "pet-carpincho",
  kind: "pet",
  order: 10,
  name: { es: "Tiburcio", en: "Tiburcio" },
  price: 1200,
  product: "pet_carpincho",
  pet: "carpincho",
  by: "day",
} satisfies PetItem;
