import type { BackItem } from "$lib/shop/items";

export default {
  id: "back-bodegon",
  kind: "back",
  order: 10,
  name: { es: "Mantel de bodegón", en: "Bodegón tablecloth" },
  price: 150,
  src: "/shop/back-bodegon.svg",
} satisfies BackItem;
