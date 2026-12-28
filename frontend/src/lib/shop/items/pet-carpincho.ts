import type { PetItem } from "$lib/shop/items";

export default {
  id: "pet-carpincho",
  kind: "pet",
  order: 10,
  name: { es: "Tiburcio, el carpincho", en: "Tiburcio the capybara" },
  price: 1200,
  product: "pet_carpincho",
  pet: "carpincho",
  by: "day",
} satisfies PetItem;
