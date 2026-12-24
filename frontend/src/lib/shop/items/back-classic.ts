import { CARD_BACK } from "$lib/cards";
import type { BackItem } from "$lib/shop/items";

export default {
  id: "back-classic",
  kind: "back",
  order: 0,
  name: { es: "El de siempre", en: "The usual one" },
  price: 0,
  src: CARD_BACK,
} satisfies BackItem;
