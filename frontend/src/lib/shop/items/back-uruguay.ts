import type { BackItem } from "$lib/shop/items";

export default {
  id: "back-uruguay",
  kind: "back",
  order: 50,
  name: { es: "Bahía uruguaya", en: "Uruguayan bay" },
  price: 200,
  src: "/shop/back-uruguay.svg",
} satisfies BackItem;
