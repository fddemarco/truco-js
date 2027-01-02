import type { BackItem } from "$lib/shop/items";

export default {
  id: "back-japan",
  kind: "back",
  order: 80,
  name: { es: "Fuji y cerezos", en: "Fuji and cherry blossom" },
  price: 200,
  src: "/shop/back-japan.svg",
} satisfies BackItem;
