/** How a batalla naval table is set up ($lib/setup). */
import type { Schemas } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { levelGroups } from "$lib/table/roster";
import type { Fleet, Tiros } from "./types";

export const NAVAL = cardGame<Schemas["NavalOptions"]>({
  id: "naval",
  name: "batalla naval",
  path: "/api/naval",
  // Always two: what stays in sight is how the turns go.
  size: {
    key: "tiros",
    values: ["uno", "repite", "salva"],
    start: "repite",
    label: "naval.tiros",
    name: (tiros) => t(`naval.tiros.${tiros as Tiros}`),
    hint: (tiros) => t(`naval.tirosHint.${tiros as Tiros}`),
  },
  places: () => 2,
  title: ({ tiros }) => t(`naval.tiros.${tiros ?? "repite"}`),
  options: [
    {
      key: "fleet",
      values: ["clasica", "cuaderno"],
      start: "clasica",
      label: "naval.fleet",
      name: (fleet) => t(`naval.fleet.${fleet as Fleet}`),
      hint: (fleet) => t(`naval.fleetHint.${fleet as Fleet}`),
      fact: (fleet) => t(`naval.fleetFact.${fleet as Fleet}`),
    },
    {
      key: "touching",
      values: [false, true],
      start: false,
      label: "naval.touching",
      hint: () => t("naval.touchingHint"),
      fact: (on) => (on ? t("naval.touchingFact") : null),
    },
    HINTS,
  ],
  party: null,
  bots: levelGroups,
  sharesDevice: true,
});

export default NAVAL;
