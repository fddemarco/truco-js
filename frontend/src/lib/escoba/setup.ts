/** How an escoba table is set up ($lib/setup). */
import type { Schemas } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { choiceGroups } from "./bots/roster";
import { FORMATS, TARGETS, type EscobaFormat } from "./types";

export const ESCOBA = cardGame<Schemas["EscobaOptions"]>({
  id: "escoba",
  name: "escoba de 15",
  path: "/api/escoba",
  size: {
    key: "format",
    values: FORMATS.map((f) => f.id),
    start: "mano_a_mano",
    name: (format) => t(`escoba.size.${format as EscobaFormat}`),
  },
  places: ({ format }) => FORMATS.find((f) => f.id === format)?.players ?? 2,
  teams: ({ format }) => format === "parejas",
  title: ({ format }) => t(`escoba.format.${format ?? "mano_a_mano"}`),
  options: [
    {
      key: "target",
      values: TARGETS,
      start: 30,
      label: "setup.target",
      fact: (target) => t("setup.to", { target: Number(target) }),
    },
    HINTS,
  ],
  party: {
    intro: ({ target }) => t("escoba.party.intro", { n: Math.round((target ?? 30) / 3) }),
    note: () => t("table.party.swapped"),
  },
  bots: choiceGroups,
  sharesDevice: true,
});

export default ESCOBA;
