import type { BackItem } from "$lib/shop/items";
import { FULL } from "$lib/shop/products";

export default {
  id: "back-sun",
  kind: "back",
  order: 40,
  name: { es: "Sol de mayo", en: "Sun of May" },
  price: null,
  product: FULL,
  src: "/shop/back-sun.svg",
} satisfies BackItem;
