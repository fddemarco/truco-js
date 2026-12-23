/** How a damas table is set up ($lib/setup). */
import { t } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { levelGroups } from "$lib/table/roster";
import type { Comer, DamasOptions } from "./types";

export default cardGame<DamasOptions>({
  id: "damas",
  name: "damas",
  path: "/api/damas",
  // Always two: what stays in sight is what happens to who doesn't take.
  size: {
    key: "comer",
    values: ["obligatorio", "soplar"],
    start: "obligatorio",
    label: "damas.comer",
    name: (comer) => t(`damas.comer.${comer as Comer}`),
    hint: (comer) => t(`damas.comerHint.${comer as Comer}`),
  },
  places: () => 2,
  title: ({ comer }) => t(`damas.comer.${comer ?? "obligatorio"}`),
  options: [HINTS],
  party: null,
  bots: levelGroups,
  sharesDevice: true,
});
