import type { BackItem } from "$lib/shop/items";

export default {
  id: "back-brazil",
  kind: "back",
  order: 60,
  name: { es: "Selva brasileña", en: "Brazilian jungle" },
  price: 200,
  src: "/shop/back-brazil.svg",
} satisfies BackItem;
