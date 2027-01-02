/** How an escoba table is set up ($lib/setup). */
import type { Schemas } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { cardGame } from "$lib/setup/cards";
import { choiceGroups } from "./bots/roster";
import { FORMATS, TARGETS, type EscobaFormat } from "./types";

export const ESCOBA = cardGame<Schemas["EscobaOptions"]>({
  id: "escoba",
  path: "/api/escoba",
  size: {
    key: "format",
    values: FORMATS.map((f) => f.id),
    start: "heads_up",
    name: (format) => t(`escoba.size.${format as EscobaFormat}`),
  },
  places: ({ format }) => FORMATS.find((f) => f.id === format)?.players ?? 2,
  teams: ({ format }) => format === "pairs",
  title: ({ format }) => t(`escoba.format.${format ?? "heads_up"}`),
  options: [
    {
      key: "target",
      values: TARGETS,
      start: 30,
      label: "setup.target",
      fact: (target) => t("setup.to", { target: Number(target) }),
    },
  ],
  bots: choiceGroups,
  sharesDevice: true,
});

export default ESCOBA;
