import type { BackItem } from "$lib/shop/items";

export default {
  id: "back-brasil",
  kind: "back",
  order: 60,
  name: { es: "Selva brasileña", en: "Brazilian jungle" },
  price: 200,
  src: "/shop/back-brasil.svg",
} satisfies BackItem;
