import type { BackItem } from "$lib/shop/items";

export default {
  id: "back-eyes",
  kind: "back",
  order: 20,
  name: { es: "Ojos de Nocturna", en: "Nocturna's eyes" },
  price: 200,
  src: "/shop/back-eyes.svg",
} satisfies BackItem;
