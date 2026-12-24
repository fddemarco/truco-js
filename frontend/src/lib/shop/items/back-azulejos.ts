import type { BackItem } from "$lib/shop/items";

export default {
  id: "back-azulejos",
  kind: "back",
  order: 30,
  name: { es: "Azulejos", en: "Tiles" },
  price: 150,
  src: "/shop/back-azulejos.svg",
} satisfies BackItem;
