/** How a naval battle table is set up ($lib/setup). */
import type { Schemas } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { levelGroups } from "$lib/table/roster";
import type { Fleet, Firing } from "./types";

export const NAVAL = cardGame<Schemas["NavalOptions"]>({
  id: "naval",
  path: "/api/naval",
  // Always two: what stays in sight is how the turns go.
  size: {
    key: "firing",
    values: ["one", "hit_again", "salvo"],
    start: "hit_again",
    label: "naval.firing",
    name: (firing) => t(`naval.firing.${firing as Firing}`),
    hint: (firing) => t(`naval.shotsHint.${firing as Firing}`),
  },
  places: () => 2,
  title: ({ firing }) => t(`naval.firing.${firing ?? "hit_again"}`),
  options: [
    {
      key: "fleet",
      values: ["classic", "notebook"],
      start: "classic",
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
  bots: levelGroups,
  sharesDevice: true,
});

export default NAVAL;
