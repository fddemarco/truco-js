import type { BackItem } from "$lib/shop/items";
import { FULL } from "$lib/shop/products";

export default {
  id: "back-zarpazo",
  kind: "back",
  order: 22,
  name: { es: "Zarpazo", en: "Claw marks" },
  price: null,
  product: FULL,
  src: "/shop/back-zarpazo.svg",
} satisfies BackItem;
