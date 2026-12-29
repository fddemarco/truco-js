import type { BackItem } from "$lib/shop/items";
import { FULL } from "$lib/shop/products";

export default {
  id: "back-sol",
  kind: "back",
  order: 40,
  name: { es: "Sol de mayo", en: "Sol de mayo" },
  price: null,
  product: FULL,
  src: "/shop/back-sol.svg",
} satisfies BackItem;
