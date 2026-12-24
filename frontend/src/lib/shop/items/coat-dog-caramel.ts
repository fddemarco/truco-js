import type { CoatItem } from "$lib/shop/items";

export default {
  id: "coat-dog-caramel",
  kind: "coat",
  order: 40,
  name: { es: "Pochoclo acaramelado", en: "Caramel Pochoclo" },
  price: 400,
  of: "dog",
  coat: { colours: { coat: "#e6a65a", sheen: "#c07f38", outline: "#7a4718" } },
} satisfies CoatItem;
