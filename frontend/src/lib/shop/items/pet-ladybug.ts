import type { PetItem } from "$lib/shop/items";

export default {
  id: "pet-ladybug",
  kind: "pet",
  order: 23,
  name: { es: "Suerte, la vaquita de San Antonio", en: "Suerte the ladybug" },
  price: 1000,
  pet: "ladybug",
  by: "day",
} satisfies PetItem;
