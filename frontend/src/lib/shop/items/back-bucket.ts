import type { BackItem } from "$lib/shop/items";

export default {
  id: "back-bucket",
  kind: "back",
  order: 26,
  name: { es: "Balde de pochoclo", en: "Popcorn bucket" },
  price: 200,
  src: "/shop/back-bucket.svg",
} satisfies BackItem;
