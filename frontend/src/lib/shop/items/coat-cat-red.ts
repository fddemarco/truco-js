import type { CoatItem } from "$lib/shop/items";

export default {
  id: "coat-cat-red",
  kind: "coat",
  order: 10,
  name: { es: "Nocturna colorada", en: "Ginger Nocturna" },
  price: 400,
  of: "cat",
  coat: {
    colours: {
      coat: "#c9652a",
      sheen: "#f0a052",
      rim: "#ffe0a8",
      outline: "#3a1608",
      far: "#93431a",
      muzzle: "#f3c48c",
      eyes: ["#c98a12", "#ffc93c", "#fff0a0"],
    },
  },
} satisfies CoatItem;
