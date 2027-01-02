import type { BackItem } from "$lib/shop/items";

export default {
  id: "back-tavern",
  kind: "back",
  order: 10,
  name: { es: "Mantel de bodegón", en: "Tavern tablecloth" },
  price: 200,
  src: "/shop/back-tavern.svg",
} satisfies BackItem;
