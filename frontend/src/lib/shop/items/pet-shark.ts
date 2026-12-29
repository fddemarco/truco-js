import type { PetItem } from "$lib/shop/items";
import { FULL } from "$lib/shop/products";

export default {
  id: "pet-shark",
  kind: "pet",
  order: 28,
  name: { es: "Sharky", en: "Sharky" },
  price: null,
  product: FULL,
  pet: "shark",
  by: "night",
} satisfies PetItem;
